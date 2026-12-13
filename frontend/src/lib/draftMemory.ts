import type { RecipientDraft } from '../components/RecipientForm';
import type { GarmentColor } from '../../../supabase/functions/_shared/types.ts';
import type { TemplateId } from '../../../supabase/functions/_shared/artwork.ts';
import type { TextColorChoice } from '../../../supabase/functions/_shared/textColor.ts';

export type CustomMemory = {
  step: 'source' | 'edit' | 'checkout';
  template: TemplateId;
  text: string;
  subtitle: string;
  garment: GarmentColor;
  /** Missing on drafts from before 109: Auto. */
  textColor?: TextColorChoice;
  imageUri: string | null;
  kind: 'png' | 'jpeg' | 'svg' | 'template';
  width?: number;
  height?: number;
  byteSize: number;
  /** Where the photo sits on the print. Missing on older drafts: the default placement. */
  imageTransform?: { scale: number; rotation: number; x: number; y: number } | null;
  artworkPath: string | null;
  draft: RecipientDraft;
};

let surpriseDraft: RecipientDraft | null = null;
let customDraft: CustomMemory | null = null;

export const draftMemory = {
  surprise: () => surpriseDraft,
  setSurprise: (value: RecipientDraft) => {
    surpriseDraft = value;
  },
  custom: () => customDraft,
  setCustom: (value: CustomMemory) => {
    customDraft = value;
  },
  clear: () => {
    surpriseDraft = null;
    customDraft = null;
  },
};
