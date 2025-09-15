import mongoose from "mongoose";
const EntrySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  text: { type: String, required: true },
  date: { type: Date, default: Date.now }
});

const Entry = mongoose.model("Entry", EntrySchema);
export default Entry;
