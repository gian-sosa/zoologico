export async function dataOrThrow(query) {
  const { data, error } = await query
  if (error) throw error
  return data
}
