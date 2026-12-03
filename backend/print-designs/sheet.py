from PIL import Image, ImageDraw, ImageFont
import json
G={'white':'#F7F4EF','black':'#1E1E1E','navy':'#1B2A4A','sand':'#D9C7A3','forest':'#1E3A32','pink':'#F2B6C6'}
rows=json.load(open('catalog.json'))
TW,TH=520,640; cols=4; n=len(rows); r=(n+cols-1)//cols
sheet=Image.new('RGB',(cols*TW,r*(TH+40)),'#E9E6E0')
d=ImageDraw.Draw(sheet)
try: f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',18)
except: f=None
for i,row in enumerate(rows):
    ox,oy=(i%cols)*TW,(i//cols)*(TH+40)
    col=G[row['garment_color']]
    # tee silhouette
    s=TW/520
    pts=[(150,60),(215,60),(260,90),(305,60),(370,60),(480,150),(430,230),(385,200),(385,570),(135,570),(135,200),(90,230),(40,150)]
    pts=[(ox+x,oy+y+10) for x,y in pts]
    d.polygon(pts,fill=col,outline='#9a968e')
    art=Image.open(f"png/{row['id']}.png")
    # print area ~ 250px wide on tee: scale canvas 4500 -> 250*? ; canvas covers 35cm of 250px chest
    sc=250/4500*1.15
    a=art.resize((int(4500*sc),int(5400*sc)),Image.LANCZOS)
    layer=Image.new('RGBA',sheet.size,(0,0,0,0))
    layer.paste(a,(int(ox+260-a.width/2),int(oy+100)))
    sheet.paste(layer,(0,0),layer)
    d.text((ox+20,oy+TH-45+10),f"{row['id']}  ({row['garment_color']})",fill='#222',font=f)
sheet.save('overview.png')
print(sheet.size)
