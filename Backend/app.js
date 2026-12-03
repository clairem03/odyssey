require('dotenv').config();
const express = require('express');
const cookieParser = require('cookie-parser');
const path = require('path');

const app = express();

app.use(express.json());
app.use(cookieParser());
app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  next();
});
app.use(express.static(path.join(__dirname, '../Frontend')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/users', require('./routes/auth'));
app.use('/users', require('./routes/users'));
app.use('/programs', require('./routes/programs'));
app.use('/registrations', require('./routes/registrations'));
app.use('/organizations', require('./routes/organizations'));
app.use('/', require('./routes/sensitiveInfo'));

app.get('/', (req, res) => res.redirect('/login.html'));
app.get('/test', (req, res) => res.send('API working'));

module.exports = app;
