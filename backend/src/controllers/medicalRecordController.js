const pool = require('../config/db');
const MedicalRecord = require('../models/MedicalRecord');

// Helper: check pet belongs to user
async function petBelongsToUser(petId, userId) {
  const [rows] = await pool.query(
    `SELECT p.Pet_ID
     FROM Pet p
     JOIN Owner o ON p.Owner_ID = o.Owner_ID
     WHERE p.Pet_ID = ? AND o.User_ID = ?`,
    [petId, userId]
  );
  return rows.length > 0;
}

// CLIENT: get medical records for one of their pets (from MongoDB)
async function getRecordsForMyPet(req, res, next) {
  const petId = req.params.petId;

  try {
    const ownsPet = await petBelongsToUser(petId, req.user.userId);
    if (!ownsPet) {
      return res.status(403).json({ message: 'You can only view records for your own pets.' });
    }

    const records = await MedicalRecord.find({ petId: Number(petId) }).sort({ visitDate: -1 }).lean();
    const enrichedRecords = await enrichRecordsWithMySQLData(records);

    return res.json(enrichedRecords);
  } catch (err) {
    next(err);
  }
}

// ADMIN & VET: create medical record (stored in MongoDB)
async function createMedicalRecord(req, res, next) {
  const {
    petId,
    vetId,
    appId,
    visitDate,
    symptoms,
    diagnosis,
    treatment,
    notes,
  } = req.body;

  if (!petId || !vetId) {
    return res.status(400).json({ message: 'Pet_ID and Vet_ID are required.' });
  }

  // If VET, ensure they can only create records for themselves
  if (req.user.role === 'VET') {
    const [vetRows] = await pool.query(
      `SELECT v.Vet_ID
       FROM Vet v
       JOIN Employee e ON v.Employee_ID = e.Employee_ID
       WHERE e.User_ID = ?`,
      [req.user.userId]
    );

    if (vetRows.length === 0) {
      return res.status(404).json({ message: 'Vet profile not found.' });
    }

    const userVetId = vetRows[0].Vet_ID;
    if (Number(vetId) !== userVetId) {
      return res.status(403).json({ message: 'You can only create records as yourself.' });
    }
  }

  try {
    // Check if MongoDB is connected
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ message: 'Database connection error. MongoDB is not connected.' });
    }
    
    // Parse visitDate properly - if empty string, use current date
    let parsedVisitDate = new Date();
    if (visitDate && visitDate.trim() !== '') {
      parsedVisitDate = new Date(visitDate);
      if (isNaN(parsedVisitDate.getTime())) {
        parsedVisitDate = new Date(); // Fallback to current date if invalid
      }
    }

    const record = await MedicalRecord.create({
      petId: Number(petId),
      vetId: Number(vetId),
      appId: appId ? Number(appId) : null,
      visitDate: parsedVisitDate,
      symptoms: symptoms || null,
      diagnosis: diagnosis || null,
      treatment: treatment || null,
      notes: notes || null,
    });

    console.log('Medical record created:', record._id);
    return res.status(201).json(record);
  } catch (err) {
    console.error('Error creating medical record:', err);
    if (err.name === 'MongoServerError' || err.name === 'MongooseError') {
      return res.status(503).json({ message: 'Database connection error. Please contact administrator.' });
    }
    next(err);
  }
}

// Helper: enrich MongoDB records with MySQL data (pet names, owner names, vet names)
async function enrichRecordsWithMySQLData(records) {
  if (!records || records.length === 0) return records || [];

  const petIds = [...new Set(records.map(r => r.petId).filter(id => id != null))];
  const vetIds = [...new Set(records.map(r => r.vetId).filter(id => id != null))];

  if (petIds.length === 0 && vetIds.length === 0) {
    return records;
  }
  // if (petIds.length === 0) petIds.push(-1);
  // if (vetIds.length === 0) vetIds.push(-1);

  let petRows = [];
  let vetRows = [];

  // Fetch pet and owner data
  if (petIds.length > 0) {
    try {
      [petRows] = await pool.query(
        `SELECT p.Pet_ID, p.Pet_Name, o.Owner_FName, o.Owner_LName
         FROM Pet p
         JOIN Owner o ON p.Owner_ID = o.Owner_ID
         WHERE p.Pet_ID IN (${petIds.map(() => '?').join(',')})`,
        petIds
      );
    } catch (err) {
      console.error('Error fetching pet data:', err);
      petRows = [];
    }
  }

  // Fetch vet data
  if (vetIds.length > 0) {
    try {
      [vetRows] = await pool.query(
        `SELECT Vet_ID, Vet_FName, Vet_LName, Vet_Spec
         FROM Vet
         WHERE Vet_ID IN (${vetIds.map(() => '?').join(',')})`,
        vetIds
      );
    } catch (err) {
      console.error('Error fetching vet data:', err);
      vetRows = [];
    }
  }

  // Create lookup maps
  const petMap = new Map(petRows.map(p => [p.Pet_ID, p]));
  const vetMap = new Map(vetRows.map(v => [v.Vet_ID, v]));

  // Enrich records - ensure we always return an array
  const enriched = records.map(record => ({
    ...record,
    Pet_Name: petMap.get(record.petId)?.Pet_Name || 'Unknown',
    Owner_FName: petMap.get(record.petId)?.Owner_FName || '',
    Owner_LName: petMap.get(record.petId)?.Owner_LName || '',
    Vet_FName: vetMap.get(record.vetId)?.Vet_FName || 'Unknown',
    Vet_LName: vetMap.get(record.vetId)?.Vet_LName || '',
    Vet_Spec: vetMap.get(record.vetId)?.Vet_Spec || '',
  }));
  
  return enriched;
}

// ADMIN: list all records (for management) from MongoDB
async function listAllRecords(req, res, next) {
  try {
    // Check if MongoDB is connected
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      console.error('MongoDB not connected. State:', mongoose.connection.readyState);
      return res.json([]); // Return empty array instead of error
    }
    
    const records = await MedicalRecord.find().sort({ visitDate: -1 }).lean();
    const enrichedRecords = await enrichRecordsWithMySQLData(records);
    return res.json(enrichedRecords || []);
  } catch (err) {
    console.error('Error in listAllRecords:', err);
    // Return empty array on any error to prevent frontend crashes
    return res.json([]);
  }
}

// VET: list all medical records (same as admin view)
async function listMyVetRecords(req, res, next) {
  try {
    // Check if MongoDB is connected
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      return res.json([]);
    }
    
    // VETs can see all medical records, just like admins - use same logic as listAllRecords
    const records = await MedicalRecord.find().sort({ visitDate: -1 }).lean();
    const enrichedRecords = await enrichRecordsWithMySQLData(records);
    return res.json(enrichedRecords || []);
  } catch (err) {
    console.error('Error in listMyVetRecords:', err);
    return res.json([]);
  }
}

module.exports = {
  getRecordsForMyPet,
  createMedicalRecord,
  listAllRecords,
  listMyVetRecords,
};

