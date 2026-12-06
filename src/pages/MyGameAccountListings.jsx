import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Pencil, Trash2, Eye, Image as ImageIcon, X } from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { useGameAccountListings } from "../hooks/useGameAccountListings";

import Card from "../components/ui/Card";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";

const formatPrice = (price) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(price || 0);

const emptyForm = {
  gameName: "",
  title: "",
  description: "",
  price: "",
};

function MyGameAccountListings() {
  const { user } = useAuth();

  const {
    myListings,
    loading,
    error,
    refreshListings,
    createListing,
    updateListing,
    updateListingStatus,
    deleteListing,
  } = useGameAccountListings(user?.id);

  const [showForm, setShowForm] = useState(false);
  const [editingListing, setEditingListing] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState(null);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [selectedImages, setSelectedImages] = useState([]);

  function openCreateForm() {
    setEditingListing(null);
    setForm(emptyForm);
    setFormError("");
    setSuccessMessage("");
    setShowForm(true);
    setSelectedImages([]);
  }

  function openEditForm(listing) {
    setEditingListing(listing);
    setForm({
      gameName: listing.game_name || "",
      title: listing.title || "",
      description: listing.description || "",
      price: String(listing.price || ""),
    });
    setFormError("");
    setSuccessMessage("");
    setShowForm(true);
    setSelectedImages([]);
  }

  function closeForm() {
    if (saving) return;

    setShowForm(false);
    setEditingListing(null);
    setForm(emptyForm);
    setFormError("");
    setSelectedImages([]);
  }

  function handleInputChange(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setSaving(true);
    setFormError("");
    setSuccessMessage("");

    try {
      if (editingListing) {
        await updateListing(editingListing.id, form);
        setSuccessMessage("Your listing has been updated successfully.");
      } else {
        if (selectedImages.length === 0) {
          setFormError("Please upload at least one listing image.");
          return;
        }

        await createListing({
          ...form,
          images: selectedImages,
        });

        setSuccessMessage("Your listing has been published successfully.");
      }

      setShowForm(false);
      setEditingListing(null);
      setForm(emptyForm);
      setSelectedImages([]);

      await refreshListings();
    } catch (err) {
      console.error("Listing save failed:", err);
      setFormError(err.message || "Unable to save your listing.");
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(listing, status) {
    setActionId(listing.id);
    setFormError("");
    setSuccessMessage("");

    try {
      await updateListingStatus(listing.id, status);
      setSuccessMessage("Listing status updated successfully.");
    } catch (err) {
      console.error("Listing status update failed:", err);
      setFormError(err.message || "Unable to update listing status.");
    } finally {
      setActionId(null);
    }
  }

  async function handleDelete(listing) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${listing.title}"? This action cannot be undone.`,
    );

    if (!confirmed) return;

    setActionId(listing.id);
    setFormError("");
    setSuccessMessage("");

    try {
      await deleteListing(listing.id);
      setSuccessMessage("Listing deleted successfully.");
    } catch (err) {
      console.error("Listing deletion failed:", err);
      setFormError(err.message || "Unable to delete this listing.");
    } finally {
      setActionId(null);
    }
  }

  if (loading) {
    return (
      <Card>
        <p className="py-12 text-center text-text-secondary">
          Loading your listings...
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-text-primary md:text-3xl">
            My Listings
          </h1>
          <p className="mt-2 text-sm text-text-secondary">
            Manage your game account listings.
          </p>
        </div>

        <Button onClick={openCreateForm}>
          <Plus size={18} />
          Sell an Account
        </Button>
      </div>

      {/* Feedback */}
      {error && (
        <Card>
          <p className="text-sm text-red-400">{error}</p>
          <Button variant="outline" className="mt-3" onClick={refreshListings}>
            Try Again
          </Button>
        </Card>
      )}

      {formError && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
          {formError}
        </div>
      )}

      {successMessage && (
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-400">
          {successMessage}
        </div>
      )}

      {/* Listing form */}
      {showForm && (
        <Card>
          <div className="mb-6 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-text-primary">
                {editingListing ? "Edit Listing" : "Create a Listing"}
              </h2>
              <p className="mt-1 text-sm text-text-muted">
                Update your listing information.
              </p>
            </div>

            <button
              onClick={closeForm}
              disabled={saving}
              className="rounded-lg p-2 text-text-muted transition hover:bg-background hover:text-text-primary"
              aria-label="Close form"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm text-text-secondary">
                Game name
              </label>
              <input
                name="gameName"
                value={form.gameName}
                onChange={handleInputChange}
                required
                maxLength={80}
                placeholder="e.g. EA SPORTS FC Mobile"
                className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm text-text-primary outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-text-secondary">
                Listing title
              </label>
              <input
                name="title"
                value={form.title}
                onChange={handleInputChange}
                required
                maxLength={120}
                placeholder="Enter a clear listing title"
                className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm text-text-primary outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-text-secondary">
                Description
              </label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleInputChange}
                required
                maxLength={3000}
                rows={5}
                placeholder="Describe the listing accurately..."
                className="w-full resize-y rounded-lg border border-border bg-background px-4 py-3 text-sm text-text-primary outline-none focus:border-primary"
              />
            </div>

            {!editingListing && (
              <div>
                <label className="mb-2 block text-sm text-text-secondary">
                  Account Images
                </label>

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={(event) => {
                    const files = Array.from(event.target.files || []);

                    if (files.length > 6) {
                      setFormError("You can upload a maximum of 6 images.");
                      event.target.value = "";
                      return;
                    }

                    setFormError("");
                    setSelectedImages(files);
                  }}
                  className="w-full rounded-lg border border-border bg-background p-3 text-sm text-text-primary file:mr-4 file:rounded-lg file:border-0 file:bg-primary file:px-4 file:py-2 file:text-white"
                />

                <p className="mt-2 text-xs text-text-muted">
                  Select up to 6 JPEG, PNG or WebP images. Maximum 5 MB per
                  image.
                </p>

                {selectedImages.length > 0 && (
                  <div className="mt-4 grid grid-cols-3 gap-3">
                    {selectedImages.map((file, index) => (
                      <div key={`${file.name}-${index}`} className="relative">
                        <img
                          src={URL.createObjectURL(file)}
                          alt={`Selected image ${index + 1}`}
                          className="h-24 w-full rounded-lg object-cover"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="mb-2 block text-sm text-text-secondary">
                Price (NGN)
              </label>
              <input
                name="price"
                type="number"
                min="1"
                step="1"
                value={form.price}
                onChange={handleInputChange}
                required
                placeholder="Enter your price"
                className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm text-text-primary outline-none focus:border-primary"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <Button type="submit" disabled={saving}>
                {saving
                  ? "Publishing..."
                  : editingListing
                    ? "Save Changes"
                    : "Publish Listing"}
              </Button>
              
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={closeForm}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Listings */}
      {!myListings.length && !error ? (
        <Card>
          <div className="flex flex-col items-center py-12 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <ImageIcon size={30} />
            </div>

            <h2 className="mt-5 text-lg font-bold text-text-primary">
              No listings yet
            </h2>

            <p className="mt-2 max-w-sm text-sm leading-6 text-text-secondary">
              Your game account listings will appear here once you create them.
            </p>

            <Button className="mt-5" onClick={openCreateForm}>
              <Plus size={17} />
              Sell an Account
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {myListings.map((listing) => {
            const imageUrl = listing.images?.[0]?.image_url;

            return (
              <Card key={listing.id}>
                <div className="flex flex-col gap-4 sm:flex-row">
                  <div className="h-44 overflow-hidden rounded-xl bg-background sm:h-36 sm:w-40 sm:shrink-0">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={listing.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-text-muted">
                        <ImageIcon size={32} />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="primary">{listing.game_name}</Badge>

                      <Badge
                        variant={
                          listing.status === "active" ? "success" : "default"
                        }
                      >
                        {listing.status}
                      </Badge>
                    </div>

                    <h3 className="mt-3 line-clamp-2 font-bold text-text-primary">
                      {listing.title}
                    </h3>

                    <p className="mt-2 text-lg font-bold text-primary">
                      {formatPrice(listing.price)}
                    </p>

                    <p className="mt-1 text-xs text-text-muted">
                      {listing.images?.length || 0} photos
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
                  <Link
                    to={`/marketplace/listing/${listing.id}`}
                    className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium text-text-secondary transition hover:bg-background hover:text-text-primary"
                  >
                    <Eye size={15} />
                    View
                  </Link>

                  <button
                    onClick={() => openEditForm(listing)}
                    disabled={actionId === listing.id}
                    className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium text-text-secondary transition hover:bg-background hover:text-text-primary disabled:opacity-50"
                  >
                    <Pencil size={15} />
                    Edit
                  </button>

                  {listing.status !== "active" ? (
                    <button
                      onClick={() => handleStatusChange(listing, "active")}
                      disabled={actionId === listing.id}
                      className="rounded-lg border border-emerald-500/30 px-3 py-2 text-xs font-medium text-emerald-400 transition hover:bg-emerald-500/10 disabled:opacity-50"
                    >
                      Reactivate
                    </button>
                  ) : (
                    <>
                      <button
                        onClick={() => handleStatusChange(listing, "sold")}
                        disabled={actionId === listing.id}
                        className="rounded-lg border border-border px-3 py-2 text-xs font-medium text-text-secondary transition hover:bg-background disabled:opacity-50"
                      >
                        Mark Sold
                      </button>

                      <button
                        onClick={() =>
                          handleStatusChange(listing, "unavailable")
                        }
                        disabled={actionId === listing.id}
                        className="rounded-lg border border-border px-3 py-2 text-xs font-medium text-text-secondary transition hover:bg-background disabled:opacity-50"
                      >
                        Unavailable
                      </button>
                    </>
                  )}

                  <button
                    onClick={() => handleDelete(listing)}
                    disabled={actionId === listing.id}
                    className="inline-flex items-center gap-2 rounded-lg border border-red-500/20 px-3 py-2 text-xs font-medium text-red-400 transition hover:bg-red-500/10 disabled:opacity-50"
                  >
                    <Trash2 size={15} />
                    Delete
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default MyGameAccountListings;
