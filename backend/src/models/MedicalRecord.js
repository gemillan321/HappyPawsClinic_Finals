const mongoose = require('mongoose');

const MedicalRecordSchema = new mongoose.Schema(
  {
    petId: {
      type: Number,
      required: true,
    },
    vetId: {
      type: Number,
      required: true,
    },
    appId: {
      type: Number,
      default: null,
    },
    visitDate: {
      type: Date,
      default: Date.now,
    },
    symptoms: {
      type: String,
    },
    diagnosis: {
      type: String,
    },
    treatment: {
      type: String,
    },
    notes: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('MedicalRecord', MedicalRecordSchema);

