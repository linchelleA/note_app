import { supabase } from './supabase'

function mapMessage(row) {
  return {
    id: row.id,
    content: row.content,
    summary: row.summary,
    createdAt: row.created_at,
  }
}

export async function fetchMessages() {
  const { data, error } = await supabase
    .from('messages')
    .select('id, content, summary, created_at')
    .order('created_at', { ascending: false })

  if (error) throw error
  return (data ?? []).map(mapMessage)
}

export async function createMessage(message) {
  const payload = {
    id: message.id,
    content: message.content,
    summary: message.summary,
    created_at: message.createdAt,
  }

  const { data, error } = await supabase
    .from('messages')
    .insert(payload)
    .select('id, content, summary, created_at')
    .single()

  if (error) throw error
  return mapMessage(data)
}
