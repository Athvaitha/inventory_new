const express = require('express');
const router = express.Router();
const GlobalDeduction = require('../models/GlobalDeduction');

// GET all deductions
router.get('/', async (req, res) => {
    try {
        const deductions = await GlobalDeduction.find().sort({ date: -1 });
        res.json(deductions);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST new deduction
router.post('/', async (req, res) => {
    const { reason, amount } = req.body;

    if (!reason || !amount) {
        return res.status(400).json({ message: 'Reason and amount are required' });
    }

    const deduction = new GlobalDeduction({
        reason,
        amount: Number(amount)
    });

    try {
        const newDeduction = await deduction.save();
        res.status(201).json(newDeduction);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// DELETE deduction
router.delete('/:id', async (req, res) => {
    try {
        const deduction = await GlobalDeduction.findById(req.params.id);
        if (!deduction) {
            return res.status(404).json({ message: 'Deduction not found' });
        }
        await deduction.deleteOne();
        res.json({ message: 'Deduction deleted' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
