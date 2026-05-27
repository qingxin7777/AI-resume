// ========== 经历相关类型 ==========

export interface TagInfo {
  id: number;
  name: string;
  dimension: "skill" | "industry" | "tech" | "role" | "soft_skill";
}

export interface AIAnalysis {
  ability_analysis: string | null;
  keywords: string[] | null;
}

export interface Experience {
  id: string;
  category: "education" | "project" | "internship" | "campus_activity" | "skill_cert";
  title: string;
  organization: string | null;
  role: string | null;
  start_date: string | null;
  end_date: string | null;
  description: string;
  status: "pending" | "processing" | "ready" | "error";
  tags: TagInfo[];
  ai_analysis: AIAnalysis | null;
  created_at: string;
  updated_at: string;
}

export interface ExperienceCreate {
  category: string;
  title: string;
  organization?: string;
  role?: string;
  start_date?: string;
  end_date?: string;
  description: string;
}

// ========== JD 相关类型 ==========

export interface RoleProfile {
  title: string;
  level: string;
  department: string;
  summary: string;
}

export interface SkillItem {
  name: string;
  importance: "critical" | "important" | "nice-to-have";
}

export interface JobAnalysis {
  role_profile: RoleProfile | null;
  core_abilities: string[] | null;
  required_skills: SkillItem[] | null;
  preferred_skills: SkillItem[] | null;
  keywords: string[] | null;
}

export interface Job {
  id: string;
  title: string | null;
  company: string | null;
  raw_text: string;
  source_type: string;
  status: "pending" | "processing" | "ready" | "error";
  analysis: JobAnalysis | null;
  created_at: string;
  updated_at: string;
}

// ========== 匹配相关类型 ==========

export interface MatchResultWithExp {
  id: number;
  job_id: string;
  experience_id: string;
  vector_similarity_score: number;
  tag_overlap_score: number;
  combined_score: number;
  relevance_rank: number;
  experience_title: string;
  experience_category: string;
  experience_description: string;
  tags: string[];
}

export interface MatchResultsList {
  job_id: string;
  items: MatchResultWithExp[];
  total: number;
}

// ========== 简历相关类型 ==========

export interface ResumeExperience {
  id: number;
  experience_id: string;
  original_text: string;
  rewritten_text: string | null;
  section_order: number;
  is_selected: number;
}

export interface Resume {
  id: string;
  job_id: string;
  title: string | null;
  format: string;
  content_markdown: string | null;
  content_json: object | null;
  experiences?: ResumeExperience[];
  created_at: string;
  updated_at: string;
}

export interface ResumeGenerateRequest {
  job_id: string;
  experience_ids: string[];
  format?: string;
  title?: string;
}

// ========== API 通用类型 ==========

export interface APIResponse<T = unknown> {
  data: T;
  message: string;
}
