const pool = require('../config/db');

// Helper to check if a pet belongs to a given user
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

// CLIENT: list own pets; ADMIN/VET: list all pets
async function listPets(req, res, next) {
  try {
    if (req.user.role === 'ADMIN' || req.user.role === 'VET') {
      const [rows] = await pool.query(
        `SELECT p.*, o.Owner_FName, o.Owner_LName, b.Breed_Name, b.Species
         FROM Pet p
         JOIN Owner o ON p.Owner_ID = o.Owner_ID
         JOIN Breed b ON p.Breed_ID = b.Breed_ID`
      );
      return res.json(rows);
      console.log("User Role:", req.user.role);
    }

    // CLIENT
    const [rows] = await pool.query(
      `SELECT p.*, b.Breed_Name, b.Species
       FROM Pet p
       JOIN Owner o ON p.Owner_ID = o.Owner_ID
       JOIN Breed b ON p.Breed_ID = b.Breed_ID
       WHERE o.User_ID = ?`,
      [req.user.userId]
    );
    return res.json(rows);
  } catch (err) {
    next(err);
  }
}

// CLIENT: create pet for themselves; ADMIN: can specify Owner_ID
async function createPet(req, res, next) {
  const { ownerId, petName, breedId } = req.body;

  if (!petName || !breedId) {
    return res.status(400).json({ message: 'Pet name and breed are required.' });
  }

  try {
    let targetOwnerId = ownerId;

    if (req.user.role === 'CLIENT') {
      const [ownerRows] = await pool.query(
        'SELECT Owner_ID FROM Owner WHERE User_ID = ?',
        [req.user.userId]
      );
      if (ownerRows.length === 0) {
        return res.status(400).json({ message: 'Owner profile not found.' });
      }
      targetOwnerId = ownerRows[0].Owner_ID;
    } else if (req.user.role === 'ADMIN') {
      if (!targetOwnerId) {
        return res.status(400).json({ message: 'Owner_ID is required for ADMIN when creating a pet.' });
      }
    }

    const [result] = await pool.query(
      'INSERT INTO Pet (Owner_ID, Pet_Name, Breed_ID) VALUES (?, ?, ?)',
      [targetOwnerId, petName, breedId]
    );

    const [rows] = await pool.query(
      `SELECT p.*, b.Breed_Name, b.Species
       FROM Pet p
       JOIN Breed b ON p.Breed_ID = b.Breed_ID
       WHERE p.Pet_ID = ?`,
      [result.insertId]
    );

    return res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
}

// Update pet (CLIENT only own pets; ADMIN any)
async function updatePet(req, res, next) {
  const petId = req.params.id;
  const { petName, breedId } = req.body;

  if (!petName && !breedId) {
    return res.status(400).json({ message: 'Nothing to update.' });
  }

  try {
    if (req.user.role === 'CLIENT') {
      const ownsPet = await petBelongsToUser(petId, req.user.userId);
      if (!ownsPet) {
        return res.status(403).json({ message: 'You can only modify your own pets.' });
      }
    }

    const fields = [];
    const values = [];

    if (petName) {
      fields.push('Pet_Name = ?');
      values.push(petName);
    }
    if (breedId) {
      fields.push('Breed_ID = ?');
      values.push(breedId);
    }

    values.push(petId);

    await pool.query(
      `UPDATE Pet SET ${fields.join(', ')} WHERE Pet_ID = ?`,
      values
    );

    const [rows] = await pool.query(
      `SELECT p.*, b.Breed_Name, b.Species
       FROM Pet p
       JOIN Breed b ON p.Breed_ID = b.Breed_ID
       WHERE p.Pet_ID = ?`,
      [petId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Pet not found.' });
    }

    return res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}

// Delete pet (CLIENT only own pets; ADMIN any)
async function deletePet(req, res, next) {
  const petId = req.params.id;

  try {
    if (req.user.role === 'CLIENT') {
      const ownsPet = await petBelongsToUser(petId, req.user.userId);
      if (!ownsPet) {
        return res.status(403).json({ message: 'You can only delete your own pets.' });
      }
    }

    const [result] = await pool.query('DELETE FROM Pet WHERE Pet_ID = ?', [petId]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Pet not found.' });
    }

    return res.json({ message: 'Pet deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listPets,
  createPet,
  updatePet,
  deletePet,
};

