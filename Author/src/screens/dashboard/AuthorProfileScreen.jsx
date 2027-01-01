import { useEffect, useState } from 'react'
import { supabase, normalizeAuthor } from '../../config/supabase'
import HelpSupportModal from '../../components/common/HelpSupportModal'
import LegalPoliciesModal, { LEGAL_POLICIES } from '../../components/common/LegalPoliciesModal'

const createProfileForm = author => ({
  name: author?.name || '',
  penName: author?.penName || '',
  email: author?.email || '',
  phone: author?.phone || '',
  genre: author?.genre || '',
  experience: author?.experience || '',
  publishedBooks: author?.publishedBooks ?? 0,
  bio: author?.bio || '',
})

const experienceOptions = [
  'Less than 1 year',
  '1–3 years',
  '3–5 years',
  '5–10 years',
  '10+ years',
]

const genreOptions = [
  'Fiction', 'Non-Fiction', 'Mystery & Thriller', 'Romance', 'Science Fiction',
  'Fantasy', 'Horror', 'Biography', 'Self-Help', 'Poetry', "Children's", 'History',
]

const isBlankOrDefaultPublisher = value => {
  const normalized = String(value || '').trim().toLowerCase()
  return !normalized || normalized === 'bookbazar'
}

const resolveCreatorName = authorObj => {
  const rawName = String(authorObj?.publisherName || authorObj?.publisher_name || '').trim()
  if (rawName && rawName.toLowerCase() !== 'bookbazar') return rawName
  return 'BookBazar'
}

export default function AuthorProfileScreen({ author, onAuthorUpdated }) {
  const [form, setForm] = useState(() => createProfileForm(author))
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
  const [profilePhoto, setProfilePhoto] = useState(author?.profilePhoto || '')
  const [createdBy, setCreatedBy] = useState(() => resolveCreatorName(author))

  useEffect(() => {
    setCreatedBy(resolveCreatorName(author))
    let active = true

    const loadCreator = async () => {
      const propVendorId = author?.publisherVendorId || author?.publisher_vendor_id || ''
      const propPublisherName = String(author?.publisherName || author?.publisher_name || '').trim()

      let freshRow = null
      try {
        if (author?.id) {
          const { data } = await supabase
            .from('authors')
            .select('*')
            .eq('id', author.id)
            .maybeSingle()
          freshRow = data || null
        }

        if (!freshRow) {
          const { data: { session } } = await supabase.auth.getSession()
          const authUserId = author?.authUserId || author?.auth_user_id || session?.user?.id || ''
          if (authUserId) {
            const { data } = await supabase
              .from('authors')
              .select('*')
              .eq('auth_user_id', authUserId)
              .maybeSingle()
            freshRow = data || null
          }
        }

        if (!freshRow && author?.email) {
          const { data } = await supabase
            .from('authors')
            .select('*')
            .ilike('email', String(author.email).trim())
            .maybeSingle()
          freshRow = data || null
        }

        let resolvedName = String(
          freshRow?.publisher_name || propPublisherName || '',
        ).trim()
        const vendorId = String(
          freshRow?.publisher_vendor_id || propVendorId || '',
        ).trim()

        if (vendorId && isBlankOrDefaultPublisher(resolvedName)) {
          let vendorRow = null
          const byId = await supabase
            .from('vendors')
            .select('store_name, owner_name')
            .eq('id', vendorId)
            .maybeSingle()
          vendorRow = byId?.data || null

          if (!vendorRow) {
            const byVendorId = await supabase
              .from('vendors')
              .select('store_name, owner_name')
              .eq('vendor_id', vendorId)
              .maybeSingle()
            vendorRow = byVendorId?.data || null
          }

          const vendorStoreName = String(
            vendorRow?.store_name || vendorRow?.owner_name || '',
          ).trim()
          if (vendorStoreName) {
            resolvedName = vendorStoreName
          }
        }

        const finalCreator = !isBlankOrDefaultPublisher(resolvedName) ? resolvedName : 'BookBazar'
        if (!active) return
        setCreatedBy(finalCreator)

        const propNormalized = !isBlankOrDefaultPublisher(propPublisherName) ? propPublisherName : 'BookBazar'
        if (freshRow && finalCreator !== propNormalized && finalCreator !== 'BookBazar') {
          const normalized = normalizeAuthor({
            ...freshRow,
            publisher_name: finalCreator,
          })
          onAuthorUpdated?.(normalized)
        }
      } catch {
        // Keep prop-derived creator name on lookup errors
      }
    }

    if (isBlankOrDefaultPublisher(author?.publisherName || author?.publisher_name) || author?.publisherVendorId || author?.publisher_vendor_id) {
      loadCreator()
    }

    return () => {
      active = false
    }
  }, [author?.id, author?.email, author?.authUserId, author?.auth_user_id, author?.publisherName, author?.publisher_name, author?.publisherVendorId, author?.publisher_vendor_id])

  useEffect(() => () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview)
  }, [photoPreview])

  const updateField = field => event => {
    setForm(current => ({ ...current, [field]: event.target.value }))
    setError('')
    setSaved(false)
  }

  const cancelEdit = () => {
    setForm(createProfileForm(author))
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
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.user) throw new Error('Your session has expired. Please sign in again.')

      const ext = photoFile.name.split('.').pop() || 'jpg'
      const filePath = `authors/${session.user.id}/${Date.now()}.${ext}`
      const { error: uploadError } = await supabase.storage
        .from('profile-photos')
        .upload(filePath, photoFile, { upsert: true, contentType: photoFile.type })
      if (uploadError) throw new Error(uploadError.message || 'Unable to upload your profile photo.')

      const { data: urlData } = supabase.storage.from('profile-photos').getPublicUrl(filePath)
      const publicUrl = urlData?.publicUrl || ''

      const { data: updatedRow, error: updateError } = await supabase
        .from('authors')
        .update({ profile_photo: publicUrl, profile_photo_path: filePath })
        .eq('auth_user_id', session.user.id)
        .select('*')
        .single()
      if (updateError || !updatedRow) {
        throw new Error(updateError?.message || 'Unable to save your profile photo.')
      }

      const updatedAuthor = normalizeAuthor(updatedRow)
      setProfilePhoto(updatedAuthor.profilePhoto || '')
      setPhotoFile(null)
      setPhotoPreview('')
      onAuthorUpdated?.(updatedAuthor)
    } catch (uploadError) {
      setPhotoError(uploadError.message || 'Unable to upload your profile photo. Please try again.')
    } finally {
      setIsUploadingPhoto(false)
    }
  }

  const saveProfile = async event => {
    event.preventDefault()
    setError('')
    setSaved(false)
    setIsSaving(true)

    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.user) throw new Error('Your session has expired. Please sign in again.')

      const { data: updatedRow, error: updateError } = await supabase
        .from('authors')
        .update({
          name: form.name.trim(),
          pen_name: form.penName.trim(),
          phone: form.phone.trim(),
          genre: form.genre,
          experience: form.experience,
          published_books: Number(form.publishedBooks || 0),
          bio: form.bio.trim(),
        })
        .eq('auth_user_id', session.user.id)
        .select('*')
        .single()

      if (updateError || !updatedRow) {
        throw new Error(updateError?.message || 'Unable to save your profile.')
      }

      const updatedAuthor = normalizeAuthor(updatedRow)
      setForm(createProfileForm(updatedAuthor))
      setProfilePhoto(updatedAuthor.profilePhoto || '')
      onAuthorUpdated?.(updatedAuthor)
      setIsEditing(false)
      setSaved(true)
    } catch (saveError) {
      setError(saveError.message || 'Unable to save your profile. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  const initials = (form.name || 'A').split(/\s+/).map(word => word[0]).join('').slice(0, 2).toUpperCase()
  const status = author?.status || 'approved'
  const statusLabel = status.charAt(0).toUpperCase() + status.slice(1)

  return (
    <div className="ad-page">
      <div className="ad-page-header ad-profile-page-header">
        <div><h1>Profile</h1><p>Manage your author account and public profile</p></div>
      </div>
      <div className="ad-profile-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div className="ad-profile-sidebar">
            <div className="ad-profile-avatar-big">
              {(photoPreview || profilePhoto)
                ? <img src={photoPreview || profilePhoto} alt="Author profile" />
                : initials}
            </div>
            {isEditing && (
              <>
                <label className="ad-profile-photo-select">
                  {photoFile ? 'Choose a different photo' : 'Add profile photo'}
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={selectPhoto} disabled={isUploadingPhoto} />
                </label>
                {photoFile && (
                  <button className="ad-profile-photo-upload" type="button" onClick={uploadPhoto} disabled={isUploadingPhoto}>
                    {isUploadingPhoto ? 'Uploading…' : 'Upload Photo'}
                  </button>
                )}
                {photoError && <p className="form-message form-message--error ad-profile-photo-error" role="alert">{photoError}</p>}
              </>
            )}
            <strong>{form.name || 'Author Name'}</strong>
            <small>Created by {createdBy}</small>
            <span className={`ad-badge ad-badge--${status === 'approved' ? 'green' : 'orange'}`} style={{ marginTop: 8 }}>{statusLabel}</span>
          </div>
          <button
            type="button"
            className="ad-save-btn"
            onClick={() => setSupportOpen(true)}
            style={{ width: '100%', justifyContent: 'center', height: '42px', borderRadius: '10px' }}
          >
            Help &amp; Support
          </button>
        </div>
        <form className="ad-profile-form" onSubmit={saveProfile}>
          <div className="ad-profile-form-heading">
            <h2>Personal Information</h2>
            <div className="ad-profile-actions">
              {isEditing ? (
                <>
                  <button className="ad-profile-cancel-btn" type="button" onClick={cancelEdit} disabled={isSaving || isUploadingPhoto}>Cancel</button>
                  <button className="ad-save-btn" type="submit" disabled={isSaving}>
                    {isSaving ? 'Saving…' : 'Save Changes'}
                  </button>
                </>
              ) : (
                <button className="ad-profile-edit-btn" type="button" onClick={() => { setIsEditing(true); setSaved(false) }}>
                  Edit
                </button>
              )}
            </div>
          </div>
          <div className="ad-form-grid">
            <label className="ad-field">
              <span>Full Name</span>
              <input value={form.name} onChange={updateField('name')} placeholder="Full name" disabled={!isEditing} required />
            </label>
            <label className="ad-field">
              <span>Pen Name</span>
              <input value={form.penName} onChange={updateField('penName')} placeholder="Pen name" disabled={!isEditing} required />
            </label>
            <label className="ad-field">
              <span>Email</span>
              <input type="email" value={form.email} readOnly title="Email changes require verification" />
            </label>
            <label className="ad-field">
              <span>Phone</span>
              <input type="tel" inputMode="numeric" maxLength={10} value={form.phone} onChange={updateField('phone')} placeholder="10-digit phone number" disabled={!isEditing} />
            </label>
            <label className="ad-field">
              <span>Primary Genre</span>
              <select value={form.genre} onChange={updateField('genre')} disabled={!isEditing} required>
                <option value="">Select a genre</option>
                {genreOptions.map(genre => <option key={genre} value={genre}>{genre}</option>)}
              </select>
            </label>
            <label className="ad-field">
              <span>Writing Experience</span>
              <select value={form.experience} onChange={updateField('experience')} disabled={!isEditing} required>
                <option value="">Select experience</option>
                {experienceOptions.map(experience => <option key={experience} value={experience}>{experience}</option>)}
              </select>
            </label>
            <label className="ad-field">
              <span>Published Books</span>
              <input type="number" min="0" step="1" value={form.publishedBooks} onChange={updateField('publishedBooks')} disabled={!isEditing} />
            </label>
            <label className="ad-field">
              <span>Created by</span>
              <input value={createdBy} readOnly title="Account creator / publisher" />
            </label>
            <label className="ad-field ad-profile-bio-field">
              <span>Short Biography</span>
              <textarea className="ad-textarea" value={form.bio} onChange={updateField('bio')} placeholder="Tell your readers about yourself…" disabled={!isEditing} required />
            </label>
          </div>
          {error && <p className="form-message form-message--error" role="alert">{error}</p>}
          {saved && <p className="form-message form-message--success" role="status">Profile saved successfully.</p>}
        </form>
      </div>
      <section className="bb-legal-card" aria-label="Legal and Policies">
        <h3>Legal &amp; Policies</h3>
        <p>Review BookBazar’s terms, privacy, data security, and royalty payment policies.</p>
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
        accessKey="93684928-3158-4e7f-a1a9-42836215d0f9"
        portalLabel="Author Portal"
        defaultName={form.name}
        defaultEmail={form.email}
        defaultPhone={form.phone}
      />
    </div>
  )
}
