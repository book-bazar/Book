import { useEffect, useState } from 'react'
import { supabase } from '../../config/supabase'
import { mapVendorRow } from '../../services/vendorService'
import HelpSupportModal from '../../components/common/HelpSupportModal'
import LegalPoliciesModal, { LEGAL_POLICIES } from '../../components/common/LegalPoliciesModal'

const createProfileForm = vendor => ({
  storeName: vendor?.storeName || '',
  ownerName: vendor?.ownerName || '',
  email: vendor?.email || '',
  phone: vendor?.phone || '',
  address: vendor?.address || '',
  city: vendor?.city || '',
  state: vendor?.state || '',
  pincode: vendor?.pincode || '',
  taxId: vendor?.taxId || '',
  category: vendor?.category || '',
})

function ProfileScreen({ vendor, onVendorUpdated }) {
  const [form, setForm] = useState(() => createProfileForm(vendor))
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [supportOpen, setSupportOpen] = useState(false)
  const [legalPolicy, setLegalPolicy] = useState(null)
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState('')
  const [photoError, setPhotoError] = useState('')
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false)
  const [profilePhoto, setProfilePhoto] = useState(vendor?.profilePhoto || '')

  useEffect(() => () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview)
  }, [photoPreview])

  const upd = field => event => {
    let value = event.target.value
    if (field === 'phone') value = value.replace(/\D/g, '').slice(0, 10)
    if (field === 'pincode') value = value.replace(/\D/g, '').slice(0, 6)
    if (field === 'taxId') value = value.toUpperCase()
    setForm(current => ({ ...current, [field]: value }))
    setError('')
    setSaved(false)
  }

  const cancelEdit = () => {
    setForm(createProfileForm(vendor))
    setError('')
    setSaved(false)
    setPhotoFile(null)
    setPhotoPreview('')
    setPhotoError('')
    setIsEditing(false)
  }

  const selectPhoto = event => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setPhotoFile(null)
      setPhotoPreview('')
      setPhotoError('Choose a JPEG, PNG, or WebP image.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoFile(null)
      setPhotoPreview('')
      setPhotoError('Profile photos must be 5 MB or smaller.')
      return
    }
    setPhotoFile(file)
    setPhotoPreview(URL.createObjectURL(file))
    setPhotoError('')
  }

  const uploadPhoto = async () => {
    if (!photoFile) {
      setPhotoError('Choose a photo before uploading.')
      return
    }
    setPhotoError('')
    setIsUploadingPhoto(true)
    try {
      const vendorId = vendor?.id || vendor?._id
      if (!vendorId) throw new Error('Your session has expired. Please sign in again.')

      const safeName = String(photoFile.name || 'avatar').replace(/[^a-zA-Z0-9._-]/g, '_')
      const storagePath = `vendors/${vendorId}/${Date.now()}-${safeName}`
      const { error: uploadError } = await supabase.storage
        .from('profile-photos')
        .upload(storagePath, photoFile, { upsert: true, contentType: photoFile.type })

      if (uploadError) {
        throw new Error(uploadError.message || 'Unable to upload your profile photo.')
      }

      const { data: urlData } = supabase.storage
        .from('profile-photos')
        .getPublicUrl(storagePath)

      const publicUrl = urlData?.publicUrl || ''
      const { data: updatedRow, error: updateError } = await supabase
        .from('vendors')
        .update({
          profile_photo: publicUrl,
          profile_photo_path: storagePath,
        })
        .eq('id', vendorId)
        .select('*')
        .single()

      if (updateError || !updatedRow) {
        throw new Error(updateError?.message || 'Unable to save your profile photo.')
      }

      const updatedVendor = mapVendorRow(updatedRow)
      localStorage.setItem('vendorUser', JSON.stringify(updatedVendor))
      setProfilePhoto(updatedVendor.profilePhoto || '')
      setPhotoFile(null)
      setPhotoPreview('')
      onVendorUpdated?.(updatedVendor)
    } catch (uploadError) {
      setPhotoError(uploadError.message || 'Unable to upload your profile photo. Please try again.')
    } finally {
      setIsUploadingPhoto(false)
    }
  }

  const save = async event => {
    event.preventDefault()
    setError('')
    setSaved(false)
    setIsSaving(true)

    try {
      const vendorId = vendor?.id || vendor?._id
      if (!vendorId) throw new Error('Your session has expired. Please sign in again.')

      const previousStoreName = String(vendor?.storeName || '').trim()
      const nextStoreName = form.storeName.trim()

      const { data: updatedRow, error: updateError } = await supabase
        .from('vendors')
        .update({
          store_name: nextStoreName,
          owner_name: form.ownerName.trim(),
          phone: form.phone.trim(),
          address: form.address.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          pincode: form.pincode.trim(),
          tax_id: form.taxId.trim(),
          category: form.category.trim(),
        })
        .eq('id', vendorId)
        .select('*')
        .single()

      if (updateError || !updatedRow) {
        throw new Error(updateError?.message || 'Unable to save your profile.')
      }

      if (nextStoreName && nextStoreName !== previousStoreName) {
        const vendorIds = [updatedRow.id, updatedRow.vendor_id, vendor?.vendorId].filter(Boolean).map(String)
        try {
          if (vendorIds.length > 0) {
            const { error: authorByIdErr } = await supabase
              .from('authors')
              .update({ publisher_name: nextStoreName })
              .in('publisher_vendor_id', vendorIds)
            if (authorByIdErr) {
              console.warn('[ProfileScreen] Failed to update authors publisher_name by vendor id:', authorByIdErr.message)
            }
          }
          if (previousStoreName) {
            const { error: authorByNameErr } = await supabase
              .from('authors')
              .update({ publisher_name: nextStoreName })
              .eq('publisher_type', 'vendor')
              .eq('publisher_name', previousStoreName)
            if (authorByNameErr) {
              console.warn('[ProfileScreen] Failed to update authors publisher_name by previous name:', authorByNameErr.message)
            }
          }
        } catch (err) {
          console.warn('[ProfileScreen] Unexpected error updating authors publisher_name:', err?.message)
        }

        try {
          if (previousStoreName) {
            const { error: booksByPubErr } = await supabase
              .from('books')
              .update({ publisher_name: nextStoreName, vendor: nextStoreName })
              .eq('publisher_name', previousStoreName)
            if (booksByPubErr) {
              console.warn('[ProfileScreen] Failed to update books by publisher_name:', booksByPubErr.message)
            }
            const { error: booksByVendorErr } = await supabase
              .from('books')
              .update({ publisher_name: nextStoreName, vendor: nextStoreName })
              .eq('vendor', previousStoreName)
            if (booksByVendorErr) {
              console.warn('[ProfileScreen] Failed to update books by vendor:', booksByVendorErr.message)
            }
          }
          if (vendorIds.length > 0) {
            const { data: vendorAuthors } = await supabase
              .from('authors')
              .select('id, author_id')
              .in('publisher_vendor_id', vendorIds)
            const authorIds = Array.from(
              new Set(
                (vendorAuthors || [])
                  .flatMap(a => [a.id, a.author_id])
                  .filter(Boolean)
                  .map(String)
              )
            )
            if (authorIds.length > 0) {
              const { error: booksByAuthorErr } = await supabase
                .from('books')
                .update({ publisher_name: nextStoreName, vendor: nextStoreName })
                .in('author_id', authorIds)
              if (booksByAuthorErr) {
                console.warn('[ProfileScreen] Failed to update books by author_id:', booksByAuthorErr.message)
              }
            }
          }
        } catch (err) {
          console.warn('[ProfileScreen] Unexpected error updating books vendor name:', err?.message)
        }
      }

      const updatedVendor = mapVendorRow(updatedRow)
      localStorage.setItem('vendorUser', JSON.stringify(updatedVendor))
      setForm(createProfileForm(updatedVendor))
      setProfilePhoto(updatedVendor.profilePhoto || '')
      onVendorUpdated?.(updatedVendor)
      setIsEditing(false)
      setSaved(true)
    } catch (saveError) {
      setError(saveError.message || 'Unable to save your profile. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  const status = vendor?.status || 'approved'
  const statusLabel = status.charAt(0).toUpperCase() + status.slice(1)
  const statusColor = status === 'approved' ? 'green' : status === 'rejected' ? 'red' : 'orange'
  const initials = (form.storeName || 'V').trim().split(/\s+/).map(word => word[0]).join('').slice(0, 2).toUpperCase()

  return (
    <div className="vd-page">
      <div className="vd-page-header"><div><h1>Profile</h1><p>Manage your publisher and account details</p></div></div>
      <div className="vd-profile-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div className="vd-profile-sidebar">
            <div className="vd-profile-avatar-big">
              {(photoPreview || profilePhoto)
                ? <img src={photoPreview || profilePhoto} alt="Vendor profile" />
                : initials}
            </div>
            {isEditing && (
              <>
                <label className="vd-profile-photo-select">
                  {photoFile ? 'Choose a different photo' : 'Add profile photo'}
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={selectPhoto} disabled={isUploadingPhoto} />
                </label>
                {photoFile && (
                  <button className="vd-profile-photo-upload" type="button" onClick={uploadPhoto} disabled={isUploadingPhoto}>
                    {isUploadingPhoto ? 'Uploading…' : 'Upload Photo'}
                  </button>
                )}
                {photoError && <p className="form-message form-message--error vd-profile-photo-error" role="alert">{photoError}</p>}
              </>
            )}
            <strong>{form.storeName || 'My Store'}</strong>
            <span className={`vd-badge vd-badge--${statusColor}`} style={{ marginTop: 8 }}>{statusLabel}</span>
          </div>
          <button
            type="button"
            className="vd-save-btn"
            onClick={() => setSupportOpen(true)}
            style={{ width: '100%', justifyContent: 'center', height: '42px', borderRadius: '10px' }}
          >
            Help &amp; Support
          </button>
        </div>
        <form className="vd-profile-form" onSubmit={save}>
          <div className="vd-profile-form-heading">
            <h2>Personal Information</h2>
            <div className="vd-profile-actions">
              {isEditing ? (
                <>
                  <button className="vd-profile-cancel-btn" type="button" onClick={cancelEdit} disabled={isSaving || isUploadingPhoto}>Cancel</button>
                  <button className="vd-save-btn" type="submit" disabled={isSaving}>
                    {isSaving ? 'Saving…' : 'Save Changes'}
                  </button>
                </>
              ) : (
                <button className="vd-profile-edit-btn" type="button" onClick={() => { setIsEditing(true); setSaved(false) }}>
                  Edit
                </button>
              )}
            </div>
          </div>
          <div className="vd-form-grid">
            <label className="vd-field">
              <span>Publisher Name</span>
              <input value={form.storeName} onChange={upd('storeName')} placeholder="Publisher name" disabled={!isEditing} required />
            </label>
            <label className="vd-field">
              <span>Owner Name</span>
              <input value={form.ownerName} onChange={upd('ownerName')} placeholder="Owner name" disabled={!isEditing} required />
            </label>
            <label className="vd-field">
              <span>Email</span>
              <input type="email" value={form.email} readOnly title="Email changes require verification" />
            </label>
            <label className="vd-field">
              <span>Phone</span>
              <input type="tel" inputMode="numeric" maxLength={10} value={form.phone} onChange={upd('phone')} placeholder="10-digit phone number" disabled={!isEditing} required />
            </label>
            <label className="vd-field">
              <span>Address</span>
              <input value={form.address} onChange={upd('address')} placeholder="Street address" disabled={!isEditing} required maxLength={200} />
            </label>
            <label className="vd-field">
              <span>City</span>
              <input value={form.city} onChange={upd('city')} placeholder="City" disabled={!isEditing} required />
            </label>
            <label className="vd-field">
              <span>State</span>
              <input value={form.state} onChange={upd('state')} placeholder="State" disabled={!isEditing} required />
            </label>
            <label className="vd-field">
              <span>Pincode</span>
              <input inputMode="numeric" maxLength={6} value={form.pincode} onChange={upd('pincode')} placeholder="6-digit PIN code" disabled={!isEditing} required />
            </label>
            <label className="vd-field">
              <span>Category</span>
              <input value={form.category} onChange={upd('category')} placeholder="Books & Stationery" disabled={!isEditing} />
            </label>
            <label className="vd-field">
              <span>GST / Tax ID</span>
              <input value={form.taxId} onChange={upd('taxId')} placeholder="15-character GSTIN (optional)" disabled={!isEditing} maxLength={15} />
            </label>
          </div>
          {error && <p className="form-message form-message--error" role="alert">{error}</p>}
          {saved && <p className="form-message form-message--success" role="status">Profile saved successfully.</p>}
        </form>
      </div>
      <section className="bb-legal-card" aria-label="Legal and Policies">
        <h3>Legal &amp; Policies</h3>
        <p>Review BookBazar’s terms, privacy, data security, and vendor payout policies.</p>
        <div className="bb-legal-pill-row">
          {LEGAL_POLICIES.map((policy) => (
            <button key={policy.id} type="button" className="bb-legal-pill-btn" onClick={() => setLegalPolicy(policy.id)}>
              {policy.label}
            </button>
          ))}
        </div>
      </section>
      <LegalPoliciesModal open={Boolean(legalPolicy)} initialPolicy={legalPolicy || 'terms'} onClose={() => setLegalPolicy(null)} />
      <HelpSupportModal
        open={supportOpen}
        onClose={() => setSupportOpen(false)}
        accessKey="c6595a7a-36bc-4241-8435-c145f220a684"
        portalLabel="Vendor Portal"
        defaultName={form.ownerName || form.storeName}
        defaultEmail={form.email}
        defaultPhone={form.phone}
      />
    </div>
  )
}

export default ProfileScreen
