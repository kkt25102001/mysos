import { getDb, queryAll } from "./db";
import { ensureSeeded } from "./seed";

export interface PlanRecord {
  id: number;
  slug: string;
  name: string;
  description: string;
  price_inr: number;
  max_vehicles: number;
  max_contacts_per_vehicle: number;
  sticker_count: number;
  features_json: string;
  badge_text: string | null;
  is_popular: number;
  is_active: number;
}

export interface FaqRecord {
  id: number;
  question: string;
  answer: string;
  sort_order: number;
  is_published: number;
}

export async function getPublicSiteData() {
  await ensureSeeded();
  const db = await getDb();

  const plans = await queryAll<PlanRecord>(
    db,
    "SELECT * FROM plans WHERE is_active = 1 ORDER BY price_inr ASC"
  );

  const faqs = await queryAll<FaqRecord>(
    db,
    "SELECT * FROM faqs WHERE is_published = 1 ORDER BY sort_order ASC, id ASC"
  );

  const settingRows = await queryAll<{ setting_key: string; setting_value: string }>(
    db,
    "SELECT setting_key, setting_value FROM website_settings"
  );

  const settings: Record<string, string> = {};
  for (const row of settingRows) {
    settings[row.setting_key] = row.setting_value;
  }

  return { plans, faqs, settings };
}
