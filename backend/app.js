const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 8080;

const ALLOWED_ROOMS = [
  'Study Room A',
  'Study Room B',
  'Study Room C',
  'Conference Room 1',
  'Student Lounge Pod'
];

// Middleware to parse incoming JSON and form data
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files (HTML, CSS, JS, images) from the 'frontend' folder
app.use(express.static(path.join(__dirname, '../frontend')));

// Default route to serve the Homepage
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// In-memory storage for room bookings (non-persistent; resets on server restart)
const bookings = [];

// API Route: Get all current bookings
app.get('/api/bookings', (req, res) => {
  res.status(200).json({
    count: bookings.length,
    bookings
  });
});

// API Route: Validate availability and process a new room booking submission
app.post('/api/bookings', (req, res) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body.email === 'string' ? req.body.email.trim() : '';
  const room = typeof req.body.room === 'string' ? req.body.room.trim() : '';
  const date = typeof req.body.date === 'string' ? req.body.date.trim() : '';
  const time = typeof req.body.time === 'string' ? req.body.time.trim() : '';

  if (!name || !email || !room || !date || !time) {
    return res.status(400).json({
      status: 'declined',
      available: false,
      message: 'Booking declined: please fill out all required booking fields.'
    });
  }

  const matchedRoom = ALLOWED_ROOMS.find(
    (r) => r.toLowerCase() === room.toLowerCase()
  );

  if (!matchedRoom) {
    return res.status(400).json({
      status: 'declined',
      available: false,
      message: `Booking declined: "${room}" is not one of the available rooms.`
    });
  }

  const alreadyBooked = bookings.some(
    (entry) =>
      entry.room.toLowerCase() === matchedRoom.toLowerCase() &&
      entry.date === date &&
      entry.time === time
  );

  if (alreadyBooked) {
    return res.status(409).json({
      status: 'declined',
      available: false,
      message: `Booking declined: ${matchedRoom} is already booked on ${date} at ${time}.`
    });
  }

  const newBooking = {
    id: `BK-${Date.now()}`,
    name,
    email,
    room: matchedRoom,
    date,
    time,
    createdAt: new Date().toISOString()
  };

  bookings.push(newBooking);

  return res.status(201).json({
    status: 'confirmed',
    available: true,
    message: `Booking confirmed: ${matchedRoom} reserved for ${name} on ${date} at ${time}.`,
    booking: newBooking
  });
});

// Fallback 404 route for undefined endpoints
app.use((req, res) => {
  res.status(404).json({
    status: 'declined',
    message: 'Route not found.'
  });
});

// Start the server
app.listen(PORT, () => {
  console.log(`UH Sugar Land Student Center server running at http://localhost:${PORT}`);
});