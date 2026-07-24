export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      sources: {
        Row: {
          id: string
          name: string
          listing_url: string
          parser_strategy: string | null
          active: boolean
          logo_url: string | null
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          listing_url: string
          parser_strategy?: string | null
          active?: boolean
          logo_url?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          listing_url?: string
          parser_strategy?: string | null
          active?: boolean
          logo_url?: string | null
          created_at?: string
        }
      }
      articles: {
        Row: {
          id: string
          source_id: string | null
          url: string
          canonical_url: string | null
          title: string
          image_url: string
          published_at: string
          raw_text: string
          scraped_at: string
          analyzed_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          source_id?: string | null
          url: string
          canonical_url?: string | null
          title: string
          image_url: string
          published_at?: string
          raw_text: string
          scraped_at?: string
          analyzed_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          source_id?: string | null
          url?: string
          canonical_url?: string | null
          title?: string
          image_url?: string
          published_at?: string
          raw_text?: string
          scraped_at?: string
          analyzed_at?: string | null
          created_at?: string
        }
      }
      article_analyses: {
        Row: {
          id: string
          article_id: string
          summary: string
          sentiment_score: number
          sentiment_label: string
          bias_score: number
          bias_label: string
          left_percentage: number
          center_percentage: number
          right_percentage: number
          confidence: number
          framing_notes: string | null
          loaded_terms: string[] | null
          disclaimer: string | null
          model_name: string | null
          embedding: number[] | string | null
          created_at: string
        }
        Insert: {
          id?: string
          article_id: string
          summary: string
          sentiment_score?: number
          sentiment_label?: string
          bias_score?: number
          bias_label?: string
          left_percentage?: number
          center_percentage?: number
          right_percentage?: number
          confidence?: number
          framing_notes?: string | null
          loaded_terms?: string[] | null
          disclaimer?: string | null
          model_name?: string | null
          embedding?: number[] | string | null
          created_at?: string
        }
        Update: {
          id?: string
          article_id?: string
          summary?: string
          sentiment_score?: number
          sentiment_label?: string
          bias_score?: number
          bias_label?: string
          left_percentage?: number
          center_percentage?: number
          right_percentage?: number
          confidence?: number
          framing_notes?: string | null
          loaded_terms?: string[] | null
          disclaimer?: string | null
          model_name?: string | null
          embedding?: number[] | string | null
          created_at?: string
        }
      }
      newsletter_subscribers: {
        Row: {
          id: string
          email: string
          subscribed_at: string
        }
        Insert: {
          id?: string
          email: string
          subscribed_at?: string
        }
        Update: {
          id?: string
          email?: string
          subscribed_at?: string
        }
      }
      bookmarks: {
        Row: {
          id: string
          user_id: string
          article_id: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          article_id: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          article_id?: string
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
