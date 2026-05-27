/**
 * Person Model
 *
 * This module defines the Person schema and model using Mongoose.
 * The Person schema includes:
 * - name: required string field
 * - age: optional number field
 * - favoriteFoods: array of strings to store the person's favorite foods
 * - createdAt: timestamp for when the person was created (auto-generated)
 */

import mongoose from "mongoose";

// Define the Person schema with appropriate field types and validation
const PersonSchema = new mongoose.Schema(
  {
    // Name field: required string
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters long"],
    },

    // Age field: optional number
    age: {
      type: Number,
      min: [0, "Age cannot be negative"],
      max: [150, "Age must be less than 150"],
    },

    // FavoriteFoods field: array of strings
    favoriteFoods: {
      type: [String],
      default: [],
    },
  },
  {
    // Add timestamps automatically (createdAt, updatedAt)
    timestamps: true,
  },
);

/**
 * Create and export the Person model
 * This model can be used to create, read, update, and delete person documents
 */
const Person = mongoose.model("Person", PersonSchema);

export default Person;
