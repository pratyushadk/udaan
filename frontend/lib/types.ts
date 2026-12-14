export type Centre = {
  id: number;
  name: string;
  location_note: string;
  photo_url: string;
  photo_credit: string;
  photo_credit_url: string;
  session_count?: number;
  average_attendance?: number;
  latest_attendance?: number;
};

export type SkillTag = {
  id: string;
  label: string;
};

export type Session = {
  id: number;
  centre_id: number;
  centre_name: string;
  date: string;
  children_present: number;
  observation: string;
  skill_tag: string | null;
  skill_label: string | null;
  created_at: string;
};

export type Summary = {
  session_count: number;
  average_attendance: number;
  attendance_low: number;
  attendance_high: number;
  skill_counts: { id: string; label: string; count: number }[];
  centres: Centre[];
};

export type Insight = {
  id: number;
  text: string;
  confidence_note: string;
  origin: "sample" | "model" | "fallback";
  created_at: string;
  sources: Session[];
};

export type CentreBriefing = {
  centre_id: number;
  centre_name: string;
  insight: Insight | null;
};

export type FocusSuggestion = {
  id: number;
  text: string;
  created_at: string;
};

export type BriefingSet = {
  goal: string;
  centres: CentreBriefing[];
  suggested_focus: FocusSuggestion | null;
};

export type Focus = {
  id: number;
  text: string;
  whatsapp_message: string;
  is_active: boolean;
  created_at: string;
  acknowledgement: "use" | "adapt" | "skip" | null;
};

export type SuggestionSet = {
  ready: boolean;
  centre_name: string;
  suggestions: { text: string; source_note: string }[];
};
