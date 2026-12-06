
import { useEffect, useState } from "react";
import { useNavigate, useParams, Navigate } from "react-router-dom";
import {
  ArrowLeft,
  MapPin,
  GraduationCap,
  MessageCircle,
  Flag,
  Image as ImageIcon,
  X,
  ChevronLeft,
  ChevronRight,
  Maximize2,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { gameAccountListingService } from "../services/gameAccountListingService";
import { messagingService } from "../services/messagingService";

import Card from "../components/ui/Card";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Avatar from "../components/ui/Avatar";

const STORAGE_BUCKET = "game-account-listings";

const formatPrice = (price) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(price || 0);

function GameAccountListingDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [listing, setListing] = useState(null);
  const [seller, setSeller] = useState(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [messaging, setMessaging] = useState(false);
  const [messageError, setMessageError] = useState("");

  const [showReportForm, setShowReportForm] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportDetails, setReportDetails] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportMessage, setReportMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function fetchListing() {
      setLoading(true);
      setError("");

      try {
        const data = await gameAccountListingService.getListingById(id);

        if (!active) return;

        if (!data) {
          setListing(null);
          return;
        }

        setListing(data);

        const { data: sellerData, error: sellerError } = await supabase
          .from("profiles")
          .select(`
            id,
            username,
            display_name,
            institution:institutions(
              name,
              state,
              city
            )
          `)
          .eq("id", data.seller_id)
          .maybeSingle();

        if (sellerError) throw sellerError;

        if (active) {
          setSeller(sellerData);
        }
      } catch (err) {
        console.error("Listing details error:", err);

        if (active) {
          setError("Unable to load this listing. Please try again.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    if (id) fetchListing();

    return () => {
      active = false;
    };
  }, [id]);

  const images = (listing?.images || [])
    .map((image) => {
      if (image.image_url) return image.image_url;
      if (image.url) return image.url;

      if (image.image_path) {
        return supabase.storage
          .from(STORAGE_BUCKET)
          .getPublicUrl(image.image_path).data.publicUrl;
      }

      return null;
    })
    .filter(Boolean);

  // Close the lightbox with Escape and navigate with arrow keys.
  useEffect(() => {
    if (!isLightboxOpen) return;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setIsLightboxOpen(false);
      }

      if (event.key === "ArrowRight" && images.length > 1) {
        setSelectedImage((current) => (current + 1) % images.length);
      }

      if (event.key === "ArrowLeft" && images.length > 1) {
        setSelectedImage(
          (current) => (current - 1 + images.length) % images.length,
        );
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isLightboxOpen, images.length]);

  function openLightbox(index = selectedImage) {
    setSelectedImage(index);
    setIsLightboxOpen(true);
  }

  function showPreviousImage(event) {
    event.stopPropagation();

    setSelectedImage(
      (current) => (current - 1 + images.length) % images.length,
    );
  }

  function showNextImage(event) {
    event.stopPropagation();

    setSelectedImage((current) => (current + 1) % images.length);
  }

  async function handleMessageSeller() {
    if (!user || !listing || !seller || messaging) return;

    setMessaging(true);
    setMessageError("");

    try {
      const conversationId =
        await messagingService.getOrCreateMarketplaceConversation(
          listing.id,
        );

      const existingMessages =
        await messagingService.getMessages(conversationId);

      const alreadyEnquired = existingMessages.some(
        (message) =>
          message.sender_id === user.id &&
          message.marketplace_listing_id === listing.id,
      );

      if (!alreadyEnquired) {
        const content =
          `Hi, I'm interested in your ${listing.game_name} account listing: ${listing.title}. Is it still available?`;

        await messagingService.sendMessage(
          conversationId,
          user.id,
          content,
          listing.id,
        );
      }

      navigate(`/messages?conversation=${conversationId}`);
    } catch (err) {
      console.error("Unable to contact seller:", err);
      setMessageError(
        err.message || "Unable to start a conversation. Please try again.",
      );
    } finally {
      setMessaging(false);
    }
  }

  async function handleReportListing(event) {
    event.preventDefault();

    if (!user || !listing || !reportReason || submittingReport) return;

    setSubmittingReport(true);
    setReportMessage("");

    try {
      await gameAccountListingService.reportListing({
        listingId: listing.id,
        reporterId: user.id,
        reason: reportReason,
        details: reportDetails.trim(),
      });

      setReportMessage("Thank you. Your report has been submitted.");
      setReportReason("");
      setReportDetails("");
      setShowReportForm(false);
    } catch (err) {
      console.error("Listing report failed:", err);
      setReportMessage(
        err.message || "Unable to submit your report. Please try again.",
      );
    } finally {
      setSubmittingReport(false);
    }
  }

  if (loading) {
    return (
      <Card>
        <p className="py-12 text-center text-text-secondary">
          Loading listing details...
        </p>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <div className="py-10 text-center">
          <p className="text-sm text-red-400">{error}</p>
          <Button
            variant="outline"
            onClick={() => window.location.reload()}
            className="mt-4"
          >
            Try Again
          </Button>
        </div>
      </Card>
    );
  }

  if (!listing) {
    return <Navigate to="/marketplace" replace />;
  }

  const isSeller = user?.id === listing.seller_id;
  const sellerName =
    seller?.display_name || seller?.username || "Seller";

  return (
    <div className="space-y-6">
      <button
        onClick={() => navigate("/marketplace")}
        className="inline-flex items-center gap-2 text-sm text-text-secondary transition hover:text-text-primary"
      >
        <ArrowLeft size={17} />
        Back to marketplace
      </button>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Listing images */}
        <div className="space-y-3 lg:col-span-3">
          <div className="group relative overflow-hidden rounded-2xl border border-border bg-background">
            {images.length > 0 ? (
              <>
                <button
                  type="button"
                  onClick={() => openLightbox(selectedImage)}
                  aria-label="View listing image in full screen"
                  className="block w-full cursor-zoom-in"
                >
                  <img
                    src={images[selectedImage]}
                    alt={listing.title}
                    className="aspect-[4/3] w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                  />
                </button>

                <button
                  type="button"
                  onClick={() => openLightbox(selectedImage)}
                  className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-black/70 px-3 py-2 text-xs font-medium text-white opacity-100 backdrop-blur-sm transition hover:bg-black/90 sm:opacity-0 sm:group-hover:opacity-100"
                >
                  <Maximize2 size={14} />
                  View full image
                </button>
              </>
            ) : (
              <div className="flex aspect-[4/3] flex-col items-center justify-center gap-3 text-text-muted">
                <ImageIcon size={42} />
                <p className="text-sm">No listing images</p>
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {images.map((image, index) => (
                <button
                  type="button"
                  key={image}
                  onClick={() => {
                    setSelectedImage(index);
                    openLightbox(index);
                  }}
                  aria-label={`View image ${index + 1}`}
                  className={`relative h-20 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    selectedImage === index
                      ? "border-primary"
                      : "border-border opacity-70 hover:opacity-100"
                  }`}
                >
                  <img
                    src={image}
                    alt={`${listing.title} image ${index + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Listing information */}
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Badge variant="primary">{listing.game_name}</Badge>

              <Badge
                variant={
                  listing.status === "active" ? "success" : "default"
                }
              >
                {listing.status}
              </Badge>
            </div>

            <h1 className="mt-5 text-2xl font-bold text-text-primary">
              {listing.title}
            </h1>

            <p className="mt-4 text-2xl font-bold text-primary">
              {formatPrice(listing.price)}
            </p>

            <div className="my-6 border-t border-border" />

            <h2 className="font-semibold text-text-primary">
              Account Description
            </h2>

            <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-text-secondary">
              {listing.description || "No description provided."}
            </p>

            {!isSeller && listing.status === "active" && (
              <div className="mt-7 space-y-3">
                <Button
                  block
                  disabled={!user || messaging}
                  onClick={handleMessageSeller}
                >
                  <MessageCircle size={17} />
                  {messaging ? "Opening conversation..." : "Message Seller"}
                </Button>

                {!user && (
                  <p className="text-center text-xs text-text-muted">
                    Sign in to contact the seller.
                  </p>
                )}

                {messageError && (
                  <p className="text-sm text-red-400">{messageError}</p>
                )}
              </div>
            )}

            {listing.status !== "active" && (
              <p className="mt-6 rounded-lg bg-background p-3 text-sm text-text-muted">
                This listing is currently {listing.status}.
              </p>
            )}

            {isSeller && (
              <Button
                block
                variant="outline"
                className="mt-6"
                onClick={() => navigate("/marketplace/my-listings")}
              >
                Manage My Listings
              </Button>
            )}
          </Card>

          {/* Seller information */}
          <Card>
            <h2 className="mb-5 font-bold text-text-primary">
              Seller Information
            </h2>

            <div className="flex items-center gap-3">
              <Avatar name={sellerName} size="lg" />

              <div className="min-w-0">
                <p className="font-semibold text-text-primary">
                  {sellerName}
                </p>
                {seller?.username && (
                  <p className="text-sm text-text-muted">
                    @{seller.username}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-5 space-y-3 text-sm text-text-secondary">
              <div className="flex items-start gap-2">
                <GraduationCap size={17} className="mt-0.5 shrink-0" />
                <span>
                  {seller?.institution?.name || "Institution not specified"}
                </span>
              </div>

              {(seller?.institution?.city || seller?.institution?.state) && (
                <div className="flex items-start gap-2">
                  <MapPin size={17} className="mt-0.5 shrink-0" />
                  <span>
                    {[seller.institution.city, seller.institution.state]
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                </div>
              )}
            </div>
          </Card>

          {/* Report listing */}
          {!isSeller && user && (
            <Card>
              <button
                onClick={() => setShowReportForm((current) => !current)}
                className="flex items-center gap-2 text-sm text-text-muted transition hover:text-red-400"
              >
                <Flag size={16} />
                Report this listing
              </button>

              {showReportForm && (
                <form onSubmit={handleReportListing} className="mt-5 space-y-4">
                  <label className="block text-sm text-text-secondary">
                    Reason for reporting
                    <select
                      required
                      value={reportReason}
                      onChange={(event) => setReportReason(event.target.value)}
                      className="mt-2 w-full rounded-lg border border-border bg-background px-3 py-3 text-sm text-text-primary outline-none focus:border-primary"
                    >
                      <option value="">Select a reason</option>
                      <option value="misleading">Misleading information</option>
                      <option value="suspicious">Suspicious listing</option>
                      <option value="prohibited">Potentially prohibited account transfer</option>
                      <option value="inappropriate">Inappropriate content</option>
                      <option value="other">Other</option>
                    </select>
                  </label>

                  <label className="block text-sm text-text-secondary">
                    Additional details (optional)
                    <textarea
                      value={reportDetails}
                      onChange={(event) => setReportDetails(event.target.value)}
                      rows={3}
                      maxLength={1000}
                      placeholder="Explain the issue..."
                      className="mt-2 w-full resize-y rounded-lg border border-border bg-background px-3 py-3 text-sm text-text-primary outline-none focus:border-primary"
                    />
                  </label>

                  <div className="flex flex-wrap gap-3">
                    <Button
                      type="submit"
                      disabled={!reportReason || submittingReport}
                    >
                      {submittingReport ? "Submitting..." : "Submit Report"}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowReportForm(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              )}

              {reportMessage && (
                <p className="mt-3 text-sm text-text-secondary">
                  {reportMessage}
                </p>
              )}
            </Card>
          )}
        </div>
      </div>

      {/* Full-screen image lightbox */}
      {isLightboxOpen && images.length > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Listing image preview"
          onClick={() => setIsLightboxOpen(false)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-3 backdrop-blur-sm sm:p-6"
        >
          {/* Close button */}
          <button
            type="button"
            onClick={() => setIsLightboxOpen(false)}
            aria-label="Close image preview"
            className="absolute right-4 top-4 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/10 text-white transition hover:bg-white/20 sm:right-6 sm:top-6"
          >
            <X size={22} />
          </button>

          {/* Image counter */}
          <div className="absolute left-4 top-5 z-20 rounded-full bg-white/10 px-4 py-2 text-sm font-medium text-white backdrop-blur-sm sm:left-6 sm:top-6">
            {selectedImage + 1} / {images.length}
          </div>

          {/* Previous image */}
          {images.length > 1 && (
            <button
              type="button"
              onClick={showPreviousImage}
              aria-label="Previous image"
              className="absolute left-2 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/10 text-white transition hover:bg-white/20 sm:left-6 sm:h-12 sm:w-12"
            >
              <ChevronLeft size={26} />
            </button>
          )}

          {/* Main preview */}
          <div
            onClick={(event) => event.stopPropagation()}
            className="flex h-full w-full items-center justify-center"
          >
            <img
              src={images[selectedImage]}
              alt={`${listing.title} preview ${selectedImage + 1}`}
              className="max-h-[85vh] max-w-full select-none object-contain"
            />
          </div>

          {/* Next image */}
          {images.length > 1 && (
            <button
              type="button"
              onClick={showNextImage}
              aria-label="Next image"
              className="absolute right-2 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/10 text-white transition hover:bg-white/20 sm:right-6 sm:h-12 sm:w-12"
            >
              <ChevronRight size={26} />
            </button>
          )}

          {/* Listing title */}
          <div className="absolute bottom-5 left-1/2 max-w-[80%] -translate-x-1/2 truncate rounded-full bg-white/10 px-4 py-2 text-center text-xs text-white/80 backdrop-blur-sm sm:bottom-6 sm:text-sm">
            {listing.title}
          </div>
        </div>
      )}
    </div>
  );
}

export default GameAccountListingDetails;
