import { Schema, model, InferSchemaType } from 'mongoose';

const TagSchema = new Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true, index: true },
}, { timestamps: true });

export type Tag = InferSchemaType<typeof TagSchema>;
export const TagModel = model('Tag', TagSchema);
