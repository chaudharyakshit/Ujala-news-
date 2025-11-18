export type ID = string;

export interface Author {
  _id: ID;
  name: string;
  slug: string;
  bio?: string;
  avatarUrl?: string;
}

export interface Category {
  _id: ID;
  name: string;
  slug: string;
}

export interface Tag {
  _id: ID;
  name: string;
  slug: string;
}

export interface MediaAsset {
  _id: ID;
  url: string;
  caption?: string;
  alt?: string;
  type: 'image' | 'video';
}

export interface Article {
  _id: ID;
  title: string;
  slug: string;
  summary: string;
  content: string;
  coverImage?: MediaAsset;
  author: Author;
  category: Category;
  tags: Tag[];
  isFeatured?: boolean;
  publishedAt: string; // ISO date
}
