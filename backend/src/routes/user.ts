import express from 'express'
import prisma from '../lib/prisma'  // Import Prisma Client

const router = express.Router()

// GET /users - Ambil semua user
router.get('/', async (req, res) => {
  try {
    const users = await prisma.user.findMany()
    res.json(users)
  } catch (error) {
    res.status(500).json({ error: 'Gagal mengambil data user' })
  }
})

// POST /users - Buat user baru
router.post('/', async (req, res) => {
  const { email, name, password } = req.body
  
  try {
    const newUser = await prisma.user.create({
      data: {
        email,
        name,
        password, // Jangan lupa hash password sebelum disimpan!
        role: 'USER'
      }
    })
    res.status(201).json(newUser)
  } catch (error) {
    res.status(400).json({ error: 'Gagal membuat user' })
  }
})

export default router