import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { prisma } from '../config/database'
import { Errors } from '../middleware/errorHandler'

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key'
const JWT_EXPIRES_IN = '7d'

export interface RegisterInput {
  email: string
  password: string
  name?: string
}

export interface LoginInput {
  email: string
  password: string
}

export const authService = {
  async register(input: RegisterInput) {
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: input.email },
    })

    if (existingUser) {
      throw Errors.Conflict('Email already registered')
    }

    // Validate password strength
    if (input.password.length < 6) {
      throw Errors.ValidationError('Password must be at least 6 characters')
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(input.password, 12)

    // Create user
    const user = await prisma.user.create({
      data: {
        email: input.email,
        password: hashedPassword,
        name: input.name,
      },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
      },
    })

    // Generate token
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    )

    return { user, token }
  },

  async login(input: LoginInput) {
    // Find user
    const user = await prisma.user.findUnique({
      where: { email: input.email },
    })

    if (!user) {
      throw Errors.Unauthorized('Invalid credentials')
    }

    // Check if user is active
    if (user.status !== 'ACTIVE') {
      throw Errors.Forbidden('Account is not active')
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(input.password, user.password)

    if (!isValidPassword) {
      throw Errors.Unauthorized('Invalid credentials')
    }

    // Generate token
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    )

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
      token,
    }
  },

  async getUserById(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        status: true,
        createdAt: true,
      },
    })

    if (!user) {
      throw Errors.NotFound('User not found')
    }

    return user
  },
}
