import mongoose, { Schema, InferSchemaType, model } from 'mongoose';

const AuthorSchema = new Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true, index: true },
  bio: { type: String },
  avatarUrl: { type: String },
}, { timestamps: true });

export type Author = InferSchemaType<typeof AuthorSchema> & { _id: mongoose.Types.ObjectId };
export const AuthorModel = model('Author', AuthorSchema);
