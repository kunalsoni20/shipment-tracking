import mongoose from 'mongoose';

// People who can log in: admins (warehouse office) and drivers.
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['admin', 'driver'], default: 'driver' },
  },
  { timestamps: true }
);

export const User = mongoose.model('User', userSchema);

// The user details that are safe to send to the browser (never the password hash).
export function safeUser(user) {
  return { id: user._id.toString(), name: user.name, email: user.email, role: user.role };
}
