import mongoose from 'mongoose';

const removedProductSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    category: { type: String, enum: ['him', 'her', 'unisex', 'bundle'], required: true },
    categoryTag: { type: String, required: true },
    badge: { type: String, default: '' },
    bottleEdition: { type: String, default: '' },
    accentColor: { type: String, default: '#c49b52' },
    softColor: { type: String, default: '#f5efe6' },
    deepColor: { type: String, default: '#38322e' },
    flavorTone: { type: String, default: '' },
    notes: { type: String, required: true },
    notesInline: { type: String, default: '' },
    topNotes: { type: String, required: true },
    heartNotes: { type: String, required: true },
    baseNotes: { type: String, required: true },
    longevity: { type: String, required: true },
    longevityShort: { type: String, required: true },
    sillage: { type: String, required: true },
    sillageShort: { type: String, required: true },
    price: { type: Number, required: true },
    originalPrice: { type: Number, required: true },
    image: { type: String, required: true },
    images: { type: [String], default: [] },
    isBundle: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
    removedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

const RemovedProduct = mongoose.model('RemovedProduct', removedProductSchema);
export default RemovedProduct;
