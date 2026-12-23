'use strict';

const express = require('express');
const cors = require('cors');
const { Op } = require('sequelize');
const {
  models: { User, Expense },
} = require('./models/models');

const UUID_PATTERN = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const INTEGER_ID_PATTERN = /^\d+$/;

const createServer = () => {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.post('/users', async (req, res, next) => {
    try {
      const { name } = req.body || {};

      if (name === undefined || name === null || name === '') {
        return res.status(400).json({ error: 'Name is required' });
      }

      const user = await User.create({ name });

      return res.status(201).json(user);
    } catch (error) {
      return next(error);
    }
  });

  app.get('/users', async (req, res, next) => {
    try {
      const users = await User.findAll({ order: [['id', 'ASC']] });

      return res.status(200).json(users);
    } catch (error) {
      return next(error);
    }
  });

  app.get('/users/:id', async (req, res, next) => {
    try {
      if (!UUID_PATTERN.test(req.params.id)) {
        return res.status(404).json({ error: 'User not found' });
      }

      const user = await User.findByPk(req.params.id);

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      return res.status(200).json(user);
    } catch (error) {
      return next(error);
    }
  });

  app.patch('/users/:id', async (req, res, next) => {
    try {
      if (!UUID_PATTERN.test(req.params.id)) {
        return res.status(404).json({ error: 'User not found' });
      }

      const user = await User.findByPk(req.params.id);

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      const { name } = req.body || {};

      if (name !== undefined) {
        if (name === null || name === '') {
          return res.status(400).json({ error: 'Name is required' });
        }

        await user.update({ name });
      }

      return res.status(200).json(user);
    } catch (error) {
      return next(error);
    }
  });

  app.delete('/users/:id', async (req, res, next) => {
    try {
      if (!UUID_PATTERN.test(req.params.id)) {
        return res.status(404).json({ error: 'User not found' });
      }

      const user = await User.findByPk(req.params.id);

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      await user.destroy();

      return res.status(204).end();
    } catch (error) {
      return next(error);
    }
  });

  app.post('/expenses', async (req, res, next) => {
    try {
      const { spentAt, title, amount, userId, category, note } = req.body || {};

      if (
        spentAt === undefined ||
        spentAt === null ||
        title === undefined ||
        title === null ||
        amount === undefined ||
        amount === null ||
        userId === undefined ||
        userId === null ||
        userId === '' ||
        !UUID_PATTERN.test(userId)
      ) {
        return res.status(400).json({ error: 'Required fields are missing' });
      }

      const user = await User.findByPk(userId);

      if (!user) {
        return res.status(400).json({ error: 'User not found' });
      }

      const expense = await Expense.create({
        spentAt,
        title,
        amount,
        userId,
        category,
        note,
      });

      return res.status(201).json(expense);
    } catch (error) {
      return next(error);
    }
  });

  app.get('/expenses', async (req, res, next) => {
    try {
      const where = {};
      const { userId, from, to, categories } = req.query;
      const spentAt = {};

      if (userId !== undefined) {
        where.userId = userId;
      }

      if (from !== undefined) {
        spentAt[Op.gte] = from;
      }

      if (to !== undefined) {
        spentAt[Op.lte] = to;
      }

      if (Object.keys(spentAt).length > 0) {
        where.spentAt = spentAt;
      }

      if (categories !== undefined) {
        where.category = {
          [Op.in]: categories
            .split(',')
            .map((category) => category.trim())
            .filter(Boolean),
        };
      }

      const expenses = await Expense.findAll({
        where,
        order: [['id', 'ASC']],
      });

      return res.status(200).json(expenses);
    } catch (error) {
      return next(error);
    }
  });

  app.get('/expenses/:id', async (req, res, next) => {
    try {
      if (!INTEGER_ID_PATTERN.test(req.params.id)) {
        return res.status(404).json({ error: 'Expense not found' });
      }

      const expense = await Expense.findByPk(req.params.id);

      if (!expense) {
        return res.status(404).json({ error: 'Expense not found' });
      }

      return res.status(200).json(expense);
    } catch (error) {
      return next(error);
    }
  });

  app.patch('/expenses/:id', async (req, res, next) => {
    try {
      if (!INTEGER_ID_PATTERN.test(req.params.id)) {
        return res.status(404).json({ error: 'Expense not found' });
      }

      const expense = await Expense.findByPk(req.params.id);

      if (!expense) {
        return res.status(404).json({ error: 'Expense not found' });
      }

      const fields = [
        'spentAt',
        'title',
        'amount',
        'category',
        'note',
        'userId',
      ];
      const updates = Object.fromEntries(
        fields
          .filter((field) => req.body && req.body[field] !== undefined)
          .map((field) => [field, req.body[field]]),
      );

      if (updates.userId !== undefined) {
        if (!UUID_PATTERN.test(updates.userId)) {
          return res.status(400).json({ error: 'User not found' });
        }

        const user = await User.findByPk(updates.userId);

        if (!user) {
          return res.status(400).json({ error: 'User not found' });
        }
      }

      await expense.update(updates);

      return res.status(200).json(expense);
    } catch (error) {
      return next(error);
    }
  });

  app.delete('/expenses/:id', async (req, res, next) => {
    try {
      if (!INTEGER_ID_PATTERN.test(req.params.id)) {
        return res.status(404).json({ error: 'Expense not found' });
      }

      const expense = await Expense.findByPk(req.params.id);

      if (!expense) {
        return res.status(404).json({ error: 'Expense not found' });
      }

      await expense.destroy();

      return res.status(204).end();
    } catch (error) {
      return next(error);
    }
  });

  app.use((error, req, res, next) => {
    if (res.headersSent) {
      return next(error);
    }

    if (
      error instanceof SyntaxError &&
      error.status === 400 &&
      'body' in error
    ) {
      return res.status(400).json({ error: 'Invalid JSON body' });
    }

    return res.status(500).json({ error: error.message });
  });

  app.use((req, res) => {
    return res.status(404).json({ error: 'Route not found' });
  });

  return app;
};

module.exports = {
  createServer,
};
