import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    qty: { type: Number, required: true, min: 1 },
    image: { type: String, required: true },
    badge: { type: String },
    selectedBottles: {
      type: [{ id: String, name: String, image: String }],
      default: undefined,
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderCode: { type: String, required: true, unique: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    customerName: { type: String, default: '' },
    customerEmail: { type: String, default: '' },
    items: { type: [orderItemSchema], required: true },
    subtotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    total: { type: Number, required: true },
    couponCode: { type: String, default: '' },
    shippingAddress: { type: String, default: '', trim: true, maxlength: 300 },
    paymentMethod: {
      type: String,
      enum: ['card', 'upi', 'cod'],
      default: 'cod',
    },
    paymentSummary: { type: String, default: '' },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'preparing', 'dispatched', 'delivered'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

const Order = mongoose.model('Order', orderSchema);
export default Order;
