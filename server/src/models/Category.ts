import { Schema, model, InferSchemaType } from 'mongoose';

const CategorySchema = new Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true, index: true },
  order: { type: Number, default: 0 },
}, { timestamps: true });

export type Category = InferSchemaType<typeof CategorySchema>;
export const CategoryModel = model('Category', CategorySchema);
