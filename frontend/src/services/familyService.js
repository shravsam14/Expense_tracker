import api from './api'

export async function fetchFamilies() {
  const { data } = await api.get('/family')
  return data
}

export async function createFamily(payload) {
  const { data } = await api.post('/family', payload)
  return data
}

export async function fetchFamilyDetail(familyId) {
  const { data } = await api.get(`/family/${familyId}`)
  return data
}

export async function updateFamily(familyId, payload) {
  const { data } = await api.put(`/family/${familyId}`, payload)
  return data
}

export async function inviteFamilyMember(familyId, payload) {
  const { data } = await api.post(`/family/${familyId}/invitations`, payload)
  return data
}

export async function fetchMyInvitations() {
  const { data } = await api.get('/family/invitations/mine')
  return data
}

export async function acceptFamilyInvitation(payload) {
  const { data } = await api.post('/family/invitations/accept', payload)
  return data
}

export async function rejectFamilyInvitation(invitationId) {
  await api.post(`/family/invitations/${invitationId}/reject`)
}

export async function updateFamilyMemberRole(familyId, memberId, role) {
  const { data } = await api.patch(`/family/${familyId}/members/${memberId}/role`, { role })
  return data
}

export async function removeFamilyMember(familyId, memberId) {
  await api.delete(`/family/${familyId}/members/${memberId}`)
}

export async function leaveFamily(familyId) {
  await api.post(`/family/${familyId}/leave`)
}

export async function transferFamilyOwnership(familyId, newOwnerMemberId) {
  const { data } = await api.post(`/family/${familyId}/transfer-ownership`, {
    newOwnerMemberId,
  })
  return data
}

export async function deleteFamily(familyId) {
  await api.delete(`/family/${familyId}`)
}

export async function fetchFamilyMemberPhotoBlobUrl(familyId, memberId) {
  const response = await api.get(`/family/${familyId}/members/${memberId}/photo`, {
    responseType: 'blob',
  })
  return URL.createObjectURL(response.data)
}
