/**
 * Person model (compiled JS)
 * Generated from Person.ts for runtime execution.
 */
import mongoose from "mongoose";

const PersonSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters long"],
    },
    age: {
      type: Number,
      min: [0, "Age cannot be negative"],
      max: [150, "Age must be less than 150"],
    },
    favoriteFoods: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  },
);

const Person = mongoose.model("Person", PersonSchema);
export default Person;
