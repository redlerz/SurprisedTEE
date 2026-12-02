import type { RecipientDraft } from '../components/RecipientForm';
import type { GarmentColor } from '../../../supabase/functions/_shared/types.ts';
import type { TemplateId } from '../../../supabase/functions/_shared/artwork.ts';

export type CustomMemory = {
  step: 'source' | 'edit' | 'ship' | 'review';
  template: TemplateId;
  text: string;
  subtitle: string;
  garment: GarmentColor;
  imageUri: string | null;
  kind: 'png' | 'jpeg' | 'svg' | 'template';
  width?: number;
  height?: number;
  byteSize: number;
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
