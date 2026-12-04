import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createStaff } from '../server/modules/staff/application/staff.mjs'
import { staffRepository } from '../server/modules/staff/infrastructure/repository.mjs'
import { staffController } from '../server/modules/staff/presentation/controller.mjs'

const user = {
  id: 'actor', email: 'actor@unsch.edu.pe', is_anonymous: false,
  app_metadata: { provider: 'google' }, email_confirmed_at: '2026-01-01',
}
const actor = { user_id: user.id, email: user.email, role: 'administrador_zoologico' }

test('personal: casos de uso con repositorio simulado, sin HTTP ni Supabase', async () => {
  const changes = []
  const staff = createStaff({ repository: {
    member: async () => actor,
    list: async () => ({
      members: [actor, { role: 'administrador_general' }, { role: 'colaborador', email: 'otro@unsch.edu.pe' }],
      invitations: [{ role: 'colaborador' }, { role: 'administrador_zoologico' }],
    }),
    change: async (...args) => changes.push(args),
  } })
  const list = await staff.list(user)
  assert.equal(list.members.length, 1)
  assert.equal(list.invitations.length, 1)
  assert.deepEqual(await staff.invite(user, { email: ' Otro@unsch.edu.pe ', role: 'colaborador' }), { ok: true })
  assert.deepEqual(await staff.revoke(user, ' Otro@unsch.edu.pe '), { ok: true })
  assert.deepEqual(changes, [
    ['actor', 'invite', 'otro@unsch.edu.pe', 'colaborador'],
    ['actor', 'revoke', 'otro@unsch.edu.pe', null],
  ])
})

test('personal: no consulta ni modifica cuentas si el actor no está autorizado', async () => {
  for (const member of [null, { ...actor, role: 'colaborador' }, { ...actor, email: 'distinto@unsch.edu.pe' }]) {
    const staff = createStaff({ repository: { member: async () => member } })
    for (const operation of [
      () => staff.list(user),
      () => staff.invite(user, { email: 'otro@unsch.edu.pe', role: 'colaborador' }),
      () => staff.revoke(user, 'otro@unsch.edu.pe'),
    ]) await assert.rejects(operation, { kind: 'forbidden' })
  }
})

test('personal: impide escalamiento, correo externo y autorrevocación', async () => {
  const staff = createStaff({ repository: { member: async () => actor } })
  for (const input of [
    { email: 'otro@unsch.edu.pe', role: 'administrador_general' },
    { email: 'otro@unsch.edu.pe', role: actor.role },
    { email: 'otro@gmail.com', role: 'colaborador' },
  ]) await assert.rejects(() => staff.invite(user, input), { kind: 'forbidden' })
  await assert.rejects(() => staff.revoke(user, user.email), { kind: 'invalid' })
  await assert.rejects(() => staff.list({ ...user, is_anonymous: true }), { kind: 'forbidden' })
})

test('personal: activación requiere identidad verificada e invitación vigente', async () => {
  const activations = []
  let pending = { role: 'colaborador', expires_at: '2026-01-03' }
  const staff = createStaff({
    now: () => Date.parse('2026-01-02'),
    repository: {
      member: async () => null,
      invitation: async () => pending,
      activate: async (...args) => { activations.push(args); return { role: args[2] } },
    },
  })
  for (const invalid of [
    { ...user, is_anonymous: true }, { ...user, app_metadata: {} },
    { ...user, email_confirmed_at: null }, { ...user, email: 'otro@gmail.com' },
  ]) await assert.rejects(() => staff.activate(invalid), { kind: 'forbidden' })
  assert.deepEqual(await staff.activate(user), { role: 'colaborador' })
  assert.deepEqual(activations, [['actor', user.email, 'colaborador']])
  pending = { ...pending, expires_at: '2026-01-01' }
  await assert.rejects(() => staff.activate(user), { kind: 'forbidden' })
  pending = null
  await assert.rejects(() => staff.activate(user), { kind: 'forbidden' })
})

test('personal: el repositorio traduce errores SQL a errores de aplicación', async () => {
  for (const [code, kind] of [['42501', 'forbidden'], ['23505', 'conflict'], ['P0002', 'missing'], ['22023', 'invalid']]) {
    const repository = staffRepository({ rpc: async (name, args) => {
      assert.equal(name, 'manage_staff')
      assert.equal(args.p_actor_id, 'actor')
      return { error: { code, message: code === '42501' ? 'No puedes asignar roles de tu nivel o superior' : '' } }
    } })
    await assert.rejects(() => repository.change('actor', 'invite', user.email, 'colaborador'), { kind })
  }
})

test('personal: permisos SQL del servidor no se presentan como error de jerarquía', async () => {
  const repository = staffRepository({
    rpc: async () => ({ error: { code: '42501', message: 'permission denied for table photo_admins' } }),
  })
  await assert.rejects(() => repository.change('actor', 'invite', user.email, 'administrador_zoologico'), {
    kind: 'internal',
    message: 'La gestión de personal no está disponible por un problema de permisos del servidor. Contacta al responsable del sistema.',
  })
})

test('personal: controlador conserva métodos, estados y respuestas HTTP', async () => {
  let body
  const response = () => ({
    statusCode: 200, headers: {},
    setHeader(key, value) { this.headers[key] = value },
    status(code) { this.statusCode = code; return this },
    json(value) { body = value; return this },
  })
  const controller = staffController(() => ({
    identity: { user: async () => user },
    staff: createStaff({ repository: { member: async () => null } }),
  }))
  const unavailable = staffController(() => null)
  let res = response()
  await unavailable.manage({ method: 'GET' }, res)
  assert.equal(res.statusCode, 503)
  res = response()
  await controller.activate({ method: 'GET' }, res)
  assert.equal(res.statusCode, 405)
  assert.equal(res.headers.Allow, 'POST')
  res = response()
  await controller.manage({ method: 'GET', headers: {} }, res)
  assert.equal(res.statusCode, 403)
  assert.deepEqual(body, { error: 'No tienes permiso para gestionar personal.' })
})
