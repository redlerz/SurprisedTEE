from fastapi import FastAPI, APIRouter, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime
import stripe

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'tee_surprise')]

# Stripe configuration (Test Mode)
stripe.api_key = os.environ.get('STRIPE_SECRET_KEY', 'sk_test_placeholder')

# Create the main app
app = FastAPI(title="Tee Surprise API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ============ MODELS ============

class UserBase(BaseModel):
    email: str
    name: str
    phone: Optional[str] = None
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    zip_code: Optional[str] = None
    country: Optional[str] = "US"
    preferred_size: Optional[str] = "M"

class UserCreate(UserBase):
    pass

class User(UserBase):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=datetime.utcnow)

class SubscriptionBase(BaseModel):
    user_id: str
    plan_name: str  # "starter", "regular", "super"
    tees_per_month: int
    size: str
    price_monthly: float

class SubscriptionCreate(SubscriptionBase):
    pass

class Subscription(SubscriptionBase):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    status: str = "active"  # active, paused, cancelled
    stripe_subscription_id: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    next_delivery: Optional[datetime] = None

class GiftCardBase(BaseModel):
    plan_type: str  # "3_month", "6_month", "12_month"
    months: int
    price: float
    recipient_name: Optional[str] = None
    recipient_email: Optional[str] = None
    sender_name: Optional[str] = None
    message: Optional[str] = None
    size: str = "M"

class GiftCardCreate(GiftCardBase):
    pass

class GiftCard(GiftCardBase):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    code: str = Field(default_factory=lambda: f"TEE-{uuid.uuid4().hex[:8].upper()}")
    purchased_at: datetime = Field(default_factory=datetime.utcnow)
    redeemed: bool = False
    redeemed_at: Optional[datetime] = None
    redeemed_by: Optional[str] = None

class OrderBase(BaseModel):
    user_id: str
    subscription_id: Optional[str] = None
    gift_card_id: Optional[str] = None
    size: str
    month_number: int = 1

class Order(OrderBase):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    status: str = "preparing"  # preparing, shipped, delivered
    tracking_number: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    shipped_at: Optional[datetime] = None
    delivered_at: Optional[datetime] = None

class PaymentIntentRequest(BaseModel):
    amount: int  # in cents
    currency: str = "usd"
    description: Optional[str] = None

class PaymentIntentResponse(BaseModel):
    client_secret: str
    payment_intent_id: str

# ============ SUBSCRIPTION PLANS ============

SUBSCRIPTION_PLANS = {
    "starter": {
        "name": "Starter",
        "tees_per_month": 1,
        "price": 29.99,
        "description": "1 surprise tee every month"
    },
    "regular": {
        "name": "Regular",
        "tees_per_month": 2,
        "price": 44.99,
        "description": "2 surprise tees every month"
    },
    "super": {
        "name": "Super Fan",
        "tees_per_month": 3,
        "price": 69.99,
        "description": "3 surprise tees every month"
    }
}

GIFT_PLANS = {
    "3_month": {
        "name": "3 Month Gift",
        "months": 3,
        "tees_total": 3,
        "price": 74.99,
        "description": "3 months of surprises (1 tee/month)"
    },
    "6_month": {
        "name": "6 Month Gift",
        "months": 6,
        "tees_total": 6,
        "price": 149.99,
        "description": "6 months of surprises (1 tee/month)"
    },
    "12_month": {
        "name": "12 Month Gift",
        "months": 12,
        "tees_total": 12,
        "price": 249.99,
        "description": "Full year of surprises (1 tee/month)"
    }
}

SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"]

# ============ API ENDPOINTS ============

@api_router.get("/")
async def root():
    return {"message": "Welcome to Tee Surprise API", "version": "1.0.0"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}

# Plans endpoints
@api_router.get("/plans/subscription")
async def get_subscription_plans():
    return {"plans": SUBSCRIPTION_PLANS}

@api_router.get("/plans/gift")
async def get_gift_plans():
    return {"plans": GIFT_PLANS}

@api_router.get("/sizes")
async def get_sizes():
    return {"sizes": SIZES}

# User endpoints
@api_router.post("/users", response_model=User)
async def create_user(user_data: UserCreate):
    # Check if user with email exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        # Return existing user
        return User(**existing)
    
    user = User(**user_data.dict())
    await db.users.insert_one(user.dict())
    logger.info(f"Created new user: {user.email}")
    return user

@api_router.get("/users/{user_id}", response_model=User)
async def get_user(user_id: str):
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return User(**user)

@api_router.get("/users/email/{email}", response_model=User)
async def get_user_by_email(email: str):
    user = await db.users.find_one({"email": email})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return User(**user)

@api_router.put("/users/{user_id}", response_model=User)
async def update_user(user_id: str, user_data: UserCreate):
    result = await db.users.update_one(
        {"id": user_id},
        {"$set": user_data.dict()}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    updated = await db.users.find_one({"id": user_id})
    return User(**updated)

# Subscription endpoints
@api_router.post("/subscriptions", response_model=Subscription)
async def create_subscription(sub_data: SubscriptionCreate):
    subscription = Subscription(**sub_data.dict())
    await db.subscriptions.insert_one(subscription.dict())
    logger.info(f"Created subscription for user: {sub_data.user_id}")
    return subscription

@api_router.get("/subscriptions/user/{user_id}", response_model=List[Subscription])
async def get_user_subscriptions(user_id: str):
    subs = await db.subscriptions.find({"user_id": user_id}).to_list(100)
    return [Subscription(**sub) for sub in subs]

@api_router.put("/subscriptions/{sub_id}/status")
async def update_subscription_status(sub_id: str, status: str):
    if status not in ["active", "paused", "cancelled"]:
        raise HTTPException(status_code=400, detail="Invalid status")
    
    result = await db.subscriptions.update_one(
        {"id": sub_id},
        {"$set": {"status": status}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Subscription not found")
    
    return {"message": f"Subscription status updated to {status}"}

# Gift Card endpoints
@api_router.post("/gift-cards", response_model=GiftCard)
async def create_gift_card(gift_data: GiftCardCreate):
    gift_card = GiftCard(**gift_data.dict())
    await db.gift_cards.insert_one(gift_card.dict())
    logger.info(f"Created gift card: {gift_card.code}")
    return gift_card

@api_router.get("/gift-cards/{code}", response_model=GiftCard)
async def get_gift_card(code: str):
    gift = await db.gift_cards.find_one({"code": code.upper()})
    if not gift:
        raise HTTPException(status_code=404, detail="Gift card not found")
    return GiftCard(**gift)

@api_router.post("/gift-cards/redeem")
async def redeem_gift_card(code: str, user_id: str):
    gift = await db.gift_cards.find_one({"code": code.upper()})
    if not gift:
        raise HTTPException(status_code=404, detail="Gift card not found")
    
    if gift.get("redeemed"):
        raise HTTPException(status_code=400, detail="Gift card already redeemed")
    
    # Mark as redeemed
    await db.gift_cards.update_one(
        {"code": code.upper()},
        {
            "$set": {
                "redeemed": True,
                "redeemed_at": datetime.utcnow(),
                "redeemed_by": user_id
            }
        }
    )
    
    # Create subscription from gift card
    plan = GIFT_PLANS.get(gift["plan_type"])
    subscription = Subscription(
        user_id=user_id,
        plan_name=f"gift_{gift['plan_type']}",
        tees_per_month=1,
        size=gift["size"],
        price_monthly=0,  # Gift - already paid
        status="active"
    )
    await db.subscriptions.insert_one(subscription.dict())
    
    logger.info(f"Gift card {code} redeemed by user {user_id}")
    return {"message": "Gift card redeemed successfully", "subscription_id": subscription.id}

# Order endpoints
@api_router.get("/orders/user/{user_id}", response_model=List[Order])
async def get_user_orders(user_id: str):
    orders = await db.orders.find({"user_id": user_id}).sort("created_at", -1).to_list(100)
    return [Order(**order) for order in orders]

# Payment endpoints (Stripe)
class PaymentSheetRequest(BaseModel):
    amount: int  # in cents
    currency: str = "usd"
    customer_email: str
    description: Optional[str] = None

class PaymentSheetResponse(BaseModel):
    payment_intent: str
    ephemeral_key: str
    customer: str
    publishable_key: str

class CheckoutSessionRequest(BaseModel):
    amount: int  # in cents
    plan_name: str
    plan_tees: int
    size: str
    customer_email: str
    customer_name: str
    success_url: str = "surprisetee://payment-success"
    cancel_url: str = "surprisetee://payment-cancel"

class CheckoutSessionResponse(BaseModel):
    checkout_url: str
    session_id: str

@api_router.post("/create-checkout-session", response_model=CheckoutSessionResponse)
async def create_checkout_session(request: CheckoutSessionRequest):
    """Create Stripe Checkout Session for hosted payment page"""
    try:
        session = stripe.checkout.Session.create(
            payment_method_types=['card'],
            line_items=[{
                'price_data': {
                    'currency': 'usd',
                    'product_data': {
                        'name': f'SURPRISEtee {request.plan_name} Plan',
                        'description': f'{request.plan_tees} tee(s)/month - Size {request.size}',
                    },
                    'unit_amount': request.amount,
                },
                'quantity': 1,
            }],
            mode='payment',
            customer_email=request.customer_email,
            success_url=request.success_url + '?session_id={CHECKOUT_SESSION_ID}',
            cancel_url=request.cancel_url,
            metadata={
                'plan_name': request.plan_name,
                'plan_tees': str(request.plan_tees),
                'size': request.size,
                'customer_name': request.customer_name,
                'customer_email': request.customer_email,
            }
        )
        
        return CheckoutSessionResponse(
            checkout_url=session.url,
            session_id=session.id
        )
    except stripe.error.StripeError as e:
        logger.error(f"Stripe checkout error: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))

@api_router.get("/checkout-session/{session_id}")
async def get_checkout_session(session_id: str):
    """Get checkout session status"""
    try:
        session = stripe.checkout.Session.retrieve(session_id)
        return {
            "status": session.payment_status,
            "customer_email": session.customer_email,
            "metadata": session.metadata,
        }
    except stripe.error.StripeError as e:
        logger.error(f"Stripe error: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))

@api_router.post("/create-payment-sheet", response_model=PaymentSheetResponse)
async def create_payment_sheet(request: PaymentSheetRequest):
    """Create payment sheet for mobile app"""
    try:
        # Check if customer exists or create new one
        customers = stripe.Customer.list(email=request.customer_email, limit=1)
        if customers.data:
            customer = customers.data[0]
        else:
            customer = stripe.Customer.create(email=request.customer_email)
        
        # Create ephemeral key for the customer
        ephemeral_key = stripe.EphemeralKey.create(
            customer=customer.id,
            stripe_version='2023-10-16',
        )
        
        # Create payment intent
        payment_intent = stripe.PaymentIntent.create(
            amount=request.amount,
            currency=request.currency,
            customer=customer.id,
            metadata={"description": request.description or "SURPRISEtee Purchase"},
            automatic_payment_methods={"enabled": True},
        )
        
        publishable_key = os.environ.get('STRIPE_PUBLISHABLE_KEY', 'pk_live_51QsVndGGgXbUR659iqnMzARI34lsut0sQqr8JGIsr0XqPsQaVLOSsHpsZjXSPjz9ziYplvZWprFFFJ2Nn6peJelt008aYkkhNb')
        
        return PaymentSheetResponse(
            payment_intent=payment_intent.client_secret,
            ephemeral_key=ephemeral_key.secret,
            customer=customer.id,
            publishable_key=publishable_key
        )
    except stripe.error.StripeError as e:
        logger.error(f"Stripe error: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))

@api_router.post("/create-payment-intent", response_model=PaymentIntentResponse)
async def create_payment_intent(request: PaymentIntentRequest):
    try:
        intent = stripe.PaymentIntent.create(
            amount=request.amount,
            currency=request.currency,
            metadata={"description": request.description or "Tee Surprise Purchase"},
            automatic_payment_methods={"enabled": True},
        )
        return PaymentIntentResponse(
            client_secret=intent.client_secret,
            payment_intent_id=intent.id
        )
    except stripe.error.StripeError as e:
        logger.error(f"Stripe error: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))

@api_router.post("/confirm-payment")
async def confirm_payment(payment_intent_id: str, user_id: str, item_type: str, item_id: str):
    """Confirm payment and activate subscription or gift card"""
    try:
        intent = stripe.PaymentIntent.retrieve(payment_intent_id)
        
        if intent.status != "succeeded":
            raise HTTPException(status_code=400, detail="Payment not completed")
        
        if item_type == "subscription":
            await db.subscriptions.update_one(
                {"id": item_id},
                {"$set": {"status": "active", "stripe_subscription_id": payment_intent_id}}
            )
        elif item_type == "gift_card":
            # Gift card is already created, just mark it as paid
            pass
        
        return {"message": "Payment confirmed", "status": "success"}
    except stripe.error.StripeError as e:
        logger.error(f"Stripe error: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))

# Serve individual download files through API
from fastapi.responses import FileResponse

@api_router.get("/download/{filename}")
async def download_file(filename: str):
    file_path = ROOT_DIR / "static" / "downloads" / filename
    logger.info(f"Looking for file at: {file_path}")
    if file_path.exists():
        return FileResponse(
            path=str(file_path),
            filename=filename,
            media_type="image/png"
        )
    raise HTTPException(status_code=404, detail=f"File not found: {filename}")

# Privacy Policy Page
@api_router.get("/privacy", response_class=HTMLResponse)
async def privacy_policy():
    return """
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Privacy Policy - SURPRISEtee</title>
        <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                background: #0a0a0a;
                color: #e0e0e0;
                line-height: 1.7;
                padding: 40px 20px;
            }
            .container { max-width: 800px; margin: 0 auto; }
            h1 {
                font-size: 2.5rem;
                margin-bottom: 10px;
                background: linear-gradient(to right, #FF3366, #FF6B6B);
                -webkit-background-clip: text;
                -webkit-text-fill-color: transparent;
            }
            .updated { color: #666; margin-bottom: 40px; font-size: 0.9rem; }
            h2 { color: #FF3366; font-size: 1.4rem; margin: 32px 0 16px 0; }
            p { margin-bottom: 16px; color: #b0b0b0; }
            ul { margin-left: 24px; margin-bottom: 16px; color: #b0b0b0; }
            li { margin-bottom: 8px; }
            a { color: #FF3366; }
        </style>
    </head>
    <body>
        <div class="container">
            <h1>Privacy Policy</h1>
            <p class="updated">Last updated: December 2024</p>
            <p>SURPRISEtee is committed to protecting your privacy. This policy explains how we collect, use, and safeguard your information.</p>
            <h2>Information We Collect</h2>
            <ul>
                <li><strong>Account Information:</strong> Name, email, phone number</li>
                <li><strong>Shipping Information:</strong> Delivery address</li>
                <li><strong>Payment Information:</strong> Processed securely through Stripe</li>
            </ul>
            <h2>How We Use Your Information</h2>
            <ul>
                <li>Process and fulfill your subscription orders</li>
                <li>Send order confirmations and shipping updates</li>
                <li>Provide customer support</li>
            </ul>
            <h2>Data Security</h2>
            <p>We implement appropriate security measures. All payments are encrypted via Stripe.</p>
            <h2>Contact Us</h2>
            <p>Email: <a href="mailto:support@surprisetee.com">support@surprisetee.com</a></p>
        </div>
    </body>
    </html>
    """

# Terms of Service Page
@api_router.get("/terms", response_class=HTMLResponse)
async def terms_of_service():
    return """
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Terms of Service - SURPRISEtee</title>
        <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                background: #0a0a0a;
                color: #e0e0e0;
                line-height: 1.7;
                padding: 40px 20px;
            }
            .container { max-width: 800px; margin: 0 auto; }
            h1 {
                font-size: 2.5rem;
                margin-bottom: 10px;
                background: linear-gradient(to right, #FF3366, #FF6B6B);
                -webkit-background-clip: text;
                -webkit-text-fill-color: transparent;
            }
            .updated { color: #666; margin-bottom: 40px; font-size: 0.9rem; }
            h2 { color: #FF3366; font-size: 1.4rem; margin: 32px 0 16px 0; }
            p { margin-bottom: 16px; color: #b0b0b0; }
            ul { margin-left: 24px; margin-bottom: 16px; color: #b0b0b0; }
            li { margin-bottom: 8px; }
            a { color: #FF3366; }
        </style>
    </head>
    <body>
        <div class="container">
            <h1>Terms of Service</h1>
            <p class="updated">Last updated: December 2024</p>
            <p>By using SURPRISEtee, you agree to these Terms.</p>
            <h2>1. Subscription Service</h2>
            <ul>
                <li>Subscriptions are billed monthly</li>
                <li>You select your size; we select unique designs</li>
                <li>Designs are a surprise and cannot be previewed</li>
            </ul>
            <h2>2. Pricing</h2>
            <ul>
                <li>Starter: 1 tee/month - $29.99</li>
                <li>Regular: 2 tees/month - $44.99</li>
                <li>Super: 3 tees/month - $69.99</li>
            </ul>
            <h2>3. Cancellation</h2>
            <ul>
                <li>Cancel anytime through the app</li>
                <li>Cancellation takes effect at end of billing period</li>
            </ul>
            <h2>4. Contact Us</h2>
            <p>Email: <a href="mailto:support@surprisetee.com">support@surprisetee.com</a></p>
        </div>
    </body>
    </html>
    """

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Download page for Play Store assets
@app.get("/api/assets", response_class=HTMLResponse)
async def get_assets_download_page():
    return """
    <!DOCTYPE html>
    <html>
    <head>
        <title>SURPRISEtee - Play Store Assets</title>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { 
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                background: #0a0a0a; 
                color: #fff; 
                min-height: 100vh;
                padding: 40px 20px;
            }
            .container { max-width: 800px; margin: 0 auto; }
            h1 { 
                font-size: 2.5rem; 
                margin-bottom: 10px;
                background: linear-gradient(to right, #FF3366, #FF6B6B);
                -webkit-background-clip: text;
                -webkit-text-fill-color: transparent;
            }
            .subtitle { color: #666; margin-bottom: 40px; }
            .section { margin-bottom: 40px; }
            .section-title { 
                font-size: 0.9rem; 
                color: #666; 
                letter-spacing: 2px;
                margin-bottom: 20px;
            }
            .grid { 
                display: grid; 
                grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
                gap: 20px;
            }
            .card {
                background: #151515;
                border-radius: 16px;
                padding: 20px;
                text-align: center;
                border: 1px solid #222;
                transition: all 0.2s;
            }
            .card:hover { border-color: #FF3366; transform: translateY(-2px); }
            .card img { 
                max-width: 100%; 
                height: 120px; 
                object-fit: contain;
                border-radius: 8px;
                margin-bottom: 12px;
            }
            .card-title { font-size: 0.85rem; color: #999; margin-bottom: 12px; }
            .btn {
                display: inline-block;
                background: linear-gradient(to right, #FF3366, #FF6B6B);
                color: #fff;
                padding: 10px 20px;
                border-radius: 20px;
                text-decoration: none;
                font-weight: 600;
                font-size: 0.85rem;
            }
            .btn:hover { opacity: 0.9; }
        </style>
    </head>
    <body>
        <div class="container">
            <h1>SURPRISEtee</h1>
            <p class="subtitle">Play Store Assets - Right-click to save or click to download</p>
            
            <div class="section">
                <h2 class="section-title">APP ICONS</h2>
                <div class="grid">
                    <div class="card">
                        <img src="/api/download/icon.png" alt="App Icon">
                        <div class="card-title">App Icon (1024x1024)</div>
                        <a href="/api/download/icon.png" download class="btn">Download</a>
                    </div>
                    <div class="card">
                        <img src="/api/download/adaptive-icon.png" alt="Adaptive Icon">
                        <div class="card-title">Adaptive Icon</div>
                        <a href="/api/download/adaptive-icon.png" download class="btn">Download</a>
                    </div>
                    <div class="card">
                        <img src="/api/download/splash-icon.png" alt="Splash Icon">
                        <div class="card-title">Splash Icon</div>
                        <a href="/api/download/splash-icon.png" download class="btn">Download</a>
                    </div>
                    <div class="card">
                        <img src="/api/download/feature-graphic.png" alt="Feature Graphic">
                        <div class="card-title">Feature Graphic</div>
                        <a href="/api/download/feature-graphic.png" download class="btn">Download</a>
                    </div>
                </div>
            </div>
            
            <div class="section">
                <h2 class="section-title">PLAY STORE SCREENSHOTS</h2>
                <div class="grid">
                    <div class="card">
                        <img src="/api/download/screenshot_1_home.png" alt="Home Screenshot">
                        <div class="card-title">Home Screen</div>
                        <a href="/api/download/screenshot_1_home.png" download class="btn">Download</a>
                    </div>
                    <div class="card">
                        <img src="/api/download/screenshot_2_plans.png" alt="Plans Screenshot">
                        <div class="card-title">Subscription Plans</div>
                        <a href="/api/download/screenshot_2_plans.png" download class="btn">Download</a>
                    </div>
                    <div class="card">
                        <img src="/api/download/screenshot_3_gift.png" alt="Gift Screenshot">
                        <div class="card-title">Gift Cards</div>
                        <a href="/api/download/screenshot_3_gift.png" download class="btn">Download</a>
                    </div>
                    <div class="card">
                        <img src="/api/download/screenshot_4_success.png" alt="Success Screenshot">
                        <div class="card-title">Success Screen</div>
                        <a href="/api/download/screenshot_4_success.png" download class="btn">Download</a>
                    </div>
                </div>
            </div>
        </div>
    </body>
    </html>
    """

# Privacy Policy Page
@api_router.get("/privacy", response_class=HTMLResponse)
async def privacy_policy():
    return """
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Privacy Policy - SURPRISEtee</title>
        <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                background: #0a0a0a;
                color: #e0e0e0;
                line-height: 1.7;
                padding: 40px 20px;
            }
            .container { max-width: 800px; margin: 0 auto; }
            h1 {
                font-size: 2.5rem;
                margin-bottom: 10px;
                background: linear-gradient(to right, #FF3366, #FF6B6B);
                -webkit-background-clip: text;
                -webkit-text-fill-color: transparent;
            }
            .updated { color: #666; margin-bottom: 40px; font-size: 0.9rem; }
            h2 { color: #FF3366; font-size: 1.4rem; margin: 32px 0 16px 0; }
            p { margin-bottom: 16px; color: #b0b0b0; }
            ul { margin-left: 24px; margin-bottom: 16px; color: #b0b0b0; }
            li { margin-bottom: 8px; }
            a { color: #FF3366; }
            .back { display: inline-block; margin-top: 40px; color: #666; text-decoration: none; }
            .back:hover { color: #FF3366; }
        </style>
    </head>
    <body>
        <div class="container">
            <h1>Privacy Policy</h1>
            <p class="updated">Last updated: December 2024</p>

            <p>SURPRISEtee ("we", "our", or "us") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, and safeguard your information when you use our mobile application and services.</p>

            <h2>Information We Collect</h2>
            <p>We collect information you provide directly to us:</p>
            <ul>
                <li><strong>Account Information:</strong> Name, email address, phone number</li>
                <li><strong>Shipping Information:</strong> Delivery address, city, state, zip code</li>
                <li><strong>Payment Information:</strong> Processed securely through Stripe (we do not store card details)</li>
                <li><strong>Size Preferences:</strong> Your selected t-shirt size</li>
            </ul>

            <h2>How We Use Your Information</h2>
            <ul>
                <li>Process and fulfill your subscription orders</li>
                <li>Send you order confirmations and shipping updates</li>
                <li>Provide customer support</li>
                <li>Improve our services and user experience</li>
                <li>Send promotional communications (with your consent)</li>
            </ul>

            <h2>Information Sharing</h2>
            <p>We do not sell your personal information. We may share your information with:</p>
            <ul>
                <li><strong>Payment Processors:</strong> Stripe for secure payment processing</li>
                <li><strong>Shipping Partners:</strong> To deliver your orders</li>
                <li><strong>Service Providers:</strong> Who assist in our operations</li>
            </ul>

            <h2>Data Security</h2>
            <p>We implement appropriate security measures to protect your personal information. All payment transactions are encrypted using SSL technology and processed through Stripe's secure platform.</p>

            <h2>Your Rights</h2>
            <p>You have the right to:</p>
            <ul>
                <li>Access your personal information</li>
                <li>Correct inaccurate data</li>
                <li>Request deletion of your data</li>
                <li>Cancel your subscription at any time</li>
            </ul>

            <h2>Cookies and Analytics</h2>
            <p>Our app may use analytics tools to understand usage patterns and improve our services. This data is anonymized and used solely for service improvement.</p>

            <h2>Children's Privacy</h2>
            <p>Our services are not intended for children under 13. We do not knowingly collect information from children under 13.</p>

            <h2>Changes to This Policy</h2>
            <p>We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new policy on this page and updating the "Last updated" date.</p>

            <h2>Contact Us</h2>
            <p>If you have questions about this Privacy Policy, please contact us at:</p>
            <p>Email: <a href="mailto:support@surprisetee.com">support@surprisetee.com</a></p>

            <a href="/" class="back">← Back to App</a>
        </div>
    </body>
    </html>
    """

# Terms of Service Page
@api_router.get("/terms", response_class=HTMLResponse)
async def terms_of_service():
    return """
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Terms of Service - SURPRISEtee</title>
        <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                background: #0a0a0a;
                color: #e0e0e0;
                line-height: 1.7;
                padding: 40px 20px;
            }
            .container { max-width: 800px; margin: 0 auto; }
            h1 {
                font-size: 2.5rem;
                margin-bottom: 10px;
                background: linear-gradient(to right, #FF3366, #FF6B6B);
                -webkit-background-clip: text;
                -webkit-text-fill-color: transparent;
            }
            .updated { color: #666; margin-bottom: 40px; font-size: 0.9rem; }
            h2 { color: #FF3366; font-size: 1.4rem; margin: 32px 0 16px 0; }
            p { margin-bottom: 16px; color: #b0b0b0; }
            ul { margin-left: 24px; margin-bottom: 16px; color: #b0b0b0; }
            li { margin-bottom: 8px; }
            a { color: #FF3366; }
            .back { display: inline-block; margin-top: 40px; color: #666; text-decoration: none; }
            .back:hover { color: #FF3366; }
        </style>
    </head>
    <body>
        <div class="container">
            <h1>Terms of Service</h1>
            <p class="updated">Last updated: December 2024</p>

            <p>Welcome to SURPRISEtee! These Terms of Service ("Terms") govern your use of our mobile application and subscription services. By using our services, you agree to these Terms.</p>

            <h2>1. Subscription Service</h2>
            <p>SURPRISEtee offers a monthly t-shirt subscription service:</p>
            <ul>
                <li>Subscriptions are billed monthly on your signup date</li>
                <li>You select your size; we select unique designs for you</li>
                <li>Designs are a surprise and cannot be previewed or exchanged based on preference</li>
                <li>Free shipping is included with all subscription plans</li>
            </ul>

            <h2>2. Pricing and Payment</h2>
            <ul>
                <li><strong>Starter Plan:</strong> 1 tee/month - $29.99/month</li>
                <li><strong>Regular Plan:</strong> 2 tees/month - $44.99/month</li>
                <li><strong>Super Plan:</strong> 3 tees/month - $69.99/month</li>
            </ul>
            <p>Prices are in USD and may be subject to change with notice. Payment is processed securely through Stripe.</p>

            <h2>3. Gift Cards</h2>
            <p>Gift cards are non-refundable and have no cash value. They expire 12 months from the purchase date unless otherwise stated.</p>

            <h2>4. Cancellation Policy</h2>
            <ul>
                <li>You may cancel your subscription at any time through the app</li>
                <li>Cancellation takes effect at the end of your current billing period</li>
                <li>No refunds for partial months or unused portions</li>
                <li>Orders already processed cannot be cancelled</li>
            </ul>

            <h2>5. Shipping and Delivery</h2>
            <ul>
                <li>We ship within the United States</li>
                <li>Delivery typically takes 5-10 business days</li>
                <li>We are not responsible for delays caused by shipping carriers</li>
                <li>You are responsible for providing accurate shipping information</li>
            </ul>

            <h2>6. Returns and Exchanges</h2>
            <p>Due to the surprise nature of our service:</p>
            <ul>
                <li>We do not accept returns based on design preference</li>
                <li>Size exchanges are available within 14 days of delivery (unworn, with tags)</li>
                <li>Defective items will be replaced at no cost</li>
            </ul>

            <h2>7. User Responsibilities</h2>
            <p>You agree to:</p>
            <ul>
                <li>Provide accurate account and payment information</li>
                <li>Keep your account credentials secure</li>
                <li>Not resell or commercially distribute our products</li>
                <li>Use our services in compliance with applicable laws</li>
            </ul>

            <h2>8. Intellectual Property</h2>
            <p>All designs, branding, and content are owned by SURPRISEtee or our licensors. You may not reproduce, distribute, or create derivative works without permission.</p>

            <h2>9. Limitation of Liability</h2>
            <p>SURPRISEtee is not liable for indirect, incidental, or consequential damages. Our total liability is limited to the amount you paid for the service.</p>

            <h2>10. Changes to Terms</h2>
            <p>We may update these Terms from time to time. Continued use of our services after changes constitutes acceptance of the new Terms.</p>

            <h2>11. Contact Us</h2>
            <p>Questions about these Terms? Contact us at:</p>
            <p>Email: <a href="mailto:support@surprisetee.com">support@surprisetee.com</a></p>

            <a href="/" class="back">← Back to App</a>
        </div>
    </body>
    </html>
    """

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
