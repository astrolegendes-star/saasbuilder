import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Types
export type Project = {
  id: string
  name: string
  slug: string
  description?: string
  github_repo?: string
  vercel_url?: string
  vercel_project_id?: string
  created_at: string
  updated_at: string
}

export type Page = {
  id: string
  project_id: string
  name: string
  path: string
  html_content?: string
  react_content?: string
  created_at: string
  updated_at: string
}

export type DbTable = {
  id: string
  project_id: string
  name: string
  columns: { name: string; type: string }[]
  created_at: string
}

export type ChatMessage = {
  id: string
  page_id: string
  role: 'user' | 'assistant'
  content: string
  created_at: string
}
