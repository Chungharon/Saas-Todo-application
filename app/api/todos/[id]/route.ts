import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'


export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const todo = await prisma.todo.findUnique({ where: { id } })
    if (!todo) return NextResponse.json({ error: 'Todo not found' }, { status: 404 })
    return NextResponse.json(todo)
  } catch (error) {
    console.error('Error fetching todo', error)
    return NextResponse.json({ error: 'Failed to fetch todo' }, { status: 500 })
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await req.json()
    const { title, completed } = body
    const updated = await prisma.todo.update({ where: { id }, data: { title, completed } })
    return NextResponse.json(updated)
  } catch (error) {
    console.error('Error updating todo', error)
    return NextResponse.json({ error: 'Failed to update todo' }, { status: 500 })
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    await prisma.todo.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting todo', error)
    return NextResponse.json({ error: 'Failed to delete todo' }, { status: 500 })
  }
}
