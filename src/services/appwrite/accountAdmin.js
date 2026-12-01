// Calls the "manage-users" Appwrite Function (see functions/manage-users). The function checks on the
// server that the caller is a Super Admin; nothing here is trusted.
const FUNCTION_ID = 'manage-users'

async function call(body) {
  const { functions, ExecutionMethod } = await import('./client')
  const execution = await functions.createExecution({
    functionId: FUNCTION_ID,
    body: JSON.stringify(body),
    async: false,
    method: ExecutionMethod.POST,
    headers: { 'content-type': 'application/json' },
  })
  let payload = {}
  try {
    payload = JSON.parse(execution.responseBody || '{}')
  } catch {
    // keep the empty payload; the status code below explains the failure
  }
  if (execution.responseStatusCode >= 400 || execution.status === 'failed') {
    throw new Error(payload.error ?? 'The account service is not available. Has the function been deployed?')
  }
  return payload
}

/** { pending: [...], members: [...], assignable: { role: label } } */
export const listAccounts = () => call({ action: 'list' })
export const assignRole = (userId, role) => call({ action: 'assign', userId, role })
export const rejectAccount = (userId) => call({ action: 'reject', userId })
