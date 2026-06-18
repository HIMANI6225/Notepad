const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Database Setup
const dbPath = path.resolve(__dirname, 'notes.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error connecting to SQLite database:', err.message);
  } else {
    console.log('Connected to SQLite database.');
    initializeDB();
  }
});

function initializeDB() {
  db.serialize(() => {
    // Create Notes table
    db.run(`
      CREATE TABLE IF NOT EXISTS notes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        body TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create Tags table
    db.run(`
      CREATE TABLE IF NOT EXISTS tags (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL
      )
    `);

    // Create Note_Tags Junction Table
    db.run(`
      CREATE TABLE IF NOT EXISTS note_tags (
        note_id INTEGER,
        tag_id INTEGER,
        PRIMARY KEY (note_id, tag_id),
        FOREIGN KEY (note_id) REFERENCES notes(id) ON DELETE CASCADE,
        FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
      )
    `);
  });
}

// Enable foreign keys
db.run("PRAGMA foreign_keys = ON");

// Normalization Helper
const normalizeTag = (tag) => {
  return tag.trim().toLowerCase();
};

// --- Endpoints ---

// GET /api/notes
// Fetch all notes with their tags
app.get('/api/notes', (req, res) => {
  const query = `
    SELECT n.id, n.title, n.body, n.created_at, GROUP_CONCAT(t.name) as tags
    FROM notes n
    LEFT JOIN note_tags nt ON n.id = nt.note_id
    LEFT JOIN tags t ON nt.tag_id = t.id
    GROUP BY n.id
    ORDER BY n.created_at DESC
  `;

  db.all(query, [], (err, rows) => {
    if (err) {
      console.error(err.message);
      return res.status(500).json({ error: 'Failed to fetch notes.' });
    }
    
    const notes = rows.map(row => ({
      ...row,
      tags: row.tags ? row.tags.split(',') : []
    }));

    res.json(notes);
  });
});

// POST /api/notes
// Create a new note and associate tags
app.post('/api/notes', (req, res) => {
  const { title, body, tags } = req.body;

  if (!title || title.trim() === '') {
    return res.status(400).json({ error: 'Title is required.' });
  }

  // Ensure tags is an array
  const rawTags = Array.isArray(tags) ? tags : [];
  
  // Normalize and deduplicate tags
  const normalizedTags = [...new Set(rawTags.map(normalizeTag).filter(t => t !== ''))];

  db.serialize(() => {
    db.run('BEGIN TRANSACTION');

    const insertNoteQuery = `INSERT INTO notes (title, body) VALUES (?, ?)`;
    db.run(insertNoteQuery, [title.trim(), body ? body.trim() : ''], function(err) {
      if (err) {
        console.error(err.message);
        db.run('ROLLBACK');
        return res.status(500).json({ error: 'Failed to create note.' });
      }

      const noteId = this.lastID;

      if (normalizedTags.length === 0) {
        db.run('COMMIT');
        return res.status(201).json({ id: noteId, title, body, tags: [] });
      }

      // Insert tags and associate them
      let tagsProcessed = 0;
      let hasError = false;

      normalizedTags.forEach(tagName => {
        const insertTagQuery = `INSERT OR IGNORE INTO tags (name) VALUES (?)`;
        db.run(insertTagQuery, [tagName], function(err) {
          if (err && !hasError) {
             hasError = true;
             console.error(err.message);
             db.run('ROLLBACK');
             return res.status(500).json({ error: 'Failed to create tags.' });
          }

          // Fetch the tag id (whether just inserted or already existed)
          db.get(`SELECT id FROM tags WHERE name = ?`, [tagName], (err, row) => {
            if (err && !hasError) {
              hasError = true;
              db.run('ROLLBACK');
              return res.status(500).json({ error: 'Failed to associate tags.' });
            }

            if (row) {
              const tagId = row.id;
              db.run(`INSERT INTO note_tags (note_id, tag_id) VALUES (?, ?)`, [noteId, tagId], (err) => {
                if (err && !hasError) {
                  hasError = true;
                  db.run('ROLLBACK');
                  return res.status(500).json({ error: 'Failed to link note and tag.' });
                }
                
                tagsProcessed++;
                if (tagsProcessed === normalizedTags.length && !hasError) {
                  db.run('COMMIT');
                  res.status(201).json({ id: noteId, title, body, tags: normalizedTags });
                }
              });
            }
          });
        });
      });
    });
  });
});

// DELETE /api/notes/:id
// Delete a note
app.delete('/api/notes/:id', (req, res) => {
  const id = req.params.id;
  
  db.run(`DELETE FROM notes WHERE id = ?`, id, function(err) {
    if (err) {
      console.error(err.message);
      return res.status(500).json({ error: 'Failed to delete note.' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Note not found.' });
    }
    res.json({ message: 'Note deleted successfully.' });
  });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
