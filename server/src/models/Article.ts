import { Schema, model, InferSchemaType, Types } from 'mongoose';

const ArticleSchema = new Schema({
  title: { type: String, required: true },
  slug: { type: String, required: true, unique: true, index: true },
  summary: { type: String, required: true },
  content: { type: String, required: true },
  coverImage: {
    url: { type: String },
    caption: { type: String },
    alt: { type: String },
    type: { type: String, enum: ['image', 'video'], default: 'image' },
  },
  author: { type: Types.ObjectId, ref: 'Author', required: true },
  category: { type: Types.ObjectId, ref: 'Category', required: true },
  tags: [{ type: Types.ObjectId, ref: 'Tag' }],
  isFeatured: { type: Boolean, default: false },
  publishedAt: { type: Date, index: true },
  status: { type: String, enum: ['draft', 'published', 'scheduled'], default: 'draft', index: true },
}, { timestamps: true });

export type Article = InferSchemaType<typeof ArticleSchema>;
export const ArticleModel = model('Article', ArticleSchema);
