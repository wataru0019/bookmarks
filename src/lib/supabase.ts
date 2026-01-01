import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY } from '$env/static/public';

export const supabase = createClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY);

// Database types
export interface Site {
	id: string;
	url: string;
	name: string;
	description: string | null;
	is_active: boolean;
	created_at: string;
	last_crawled_at: string | null;
}

export interface Category {
	id: string;
	name: string;
	description: string | null;
	color: string | null;
	created_at: string;
}

export interface Article {
	id: string;
	site_id: string;
	url: string;
	title: string;
	description: string | null;
	published_at: string | null;
	crawled_at: string;
	is_read: boolean;
	is_favorite: boolean;
	read_later: boolean;
	is_archived: boolean;
	matched_keywords: string[];
	created_at: string;
	categories?: Category[];
}
