import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GENERAL, ADMIN, COLLABORATOR, canAssign, canRevoke, validEmail } from '../server/modules/staff/domain/hierarchy.mjs'

test('solo un nivel superior puede invitar o revocar un nivel inferior',()=>{
  assert.equal(canAssign(GENERAL,ADMIN),true)
  assert.equal(canAssign(GENERAL,COLLABORATOR),true)
  assert.equal(canAssign(ADMIN,COLLABORATOR),true)
  assert.equal(canAssign(ADMIN,ADMIN),false)
  assert.equal(canAssign(ADMIN,GENERAL),false)
  assert.equal(canAssign(COLLABORATOR,ADMIN),false)
  assert.equal(canAssign(COLLABORATOR,COLLABORATOR),false)
  assert.equal(canAssign(GENERAL,GENERAL),false)
  assert.equal(canRevoke(GENERAL,GENERAL),false)
  assert.equal(canRevoke(ADMIN,GENERAL),false)
  assert.equal(canRevoke(ADMIN,ADMIN),false)
  assert.equal(canRevoke(ADMIN,COLLABORATOR),true)
  assert.equal(canRevoke(GENERAL,COLLABORATOR),true)
})
test('solo correos institucionales normalizados',()=>{
  assert.equal(validEmail('trabajador@unsch.edu.pe'),true)
  assert.equal(validEmail('trabajador@gmail.com'),false)
  assert.equal(validEmail('otro@unsch.edu.pe.malicioso.com'),false)
  assert.equal(validEmail('nombre@otro@unsch.edu.pe'),false)
})
