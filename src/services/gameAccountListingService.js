
import { supabase } from "../lib/supabase";

const LISTINGS_TABLE = "game_account_listings";
const IMAGES_TABLE = "game_account_listing_images";
const REPORTS_TABLE = "game_account_listing_reports";
const STORAGE_BUCKET = "game-account-listings";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_IMAGES = 6;

function validateImage(file) {
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

  if (!allowedTypes.includes(file.type)) {
    throw new Error("Only JPEG, PNG and WebP images are supported.");
  }

  if (file.size > MAX_IMAGE_SIZE) {
    throw new Error("Each image must be 5 MB or smaller.");
  }
}

async function uploadListingImages(files, userId, listingId) {
  if (!files?.length) return [];

  if (files.length > MAX_IMAGES) {
    throw new Error(`You can upload a maximum of ${MAX_IMAGES} images.`);
  }

  const uploadedPaths = [];

  try {
    for (const [index, file] of files.entries()) {
      validateImage(file);

      const extension = file.type.split("/")[1].replace("jpeg", "jpg");
      const path = `${userId}/${listingId}/${crypto.randomUUID()}.${extension}`;

      const { error } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(path, file, {
          contentType: file.type,
          cacheControl: "3600",
          upsert: false,
        });

      if (error) throw error;

      uploadedPaths.push({
        listing_id: listingId,
        image_path: path,
        display_order: index,
      });
    }

    const { error: imageError } = await supabase
      .from(IMAGES_TABLE)
      .insert(uploadedPaths);

    if (imageError) throw imageError;

    return uploadedPaths;
  } catch (error) {
    if (uploadedPaths.length) {
      await supabase.storage
        .from(STORAGE_BUCKET)
        .remove(uploadedPaths.map((image) => image.image_path));
    }

    throw error;
  }
}

export const gameAccountListingService = {
  async getActiveListings() {
    const { data, error } = await supabase
      .from(LISTINGS_TABLE)
      .select(`
        *,
        images:game_account_listing_images (
          id,
          image_path,
          display_order
        )
      `)
      .eq("status", "active")
      .order("created_at", { ascending: false });

    if (error) throw error;

    return (data || []).map((listing) => ({
      ...listing,
      images: (listing.images || [])
        .sort((a, b) => a.display_order - b.display_order)
        .map((image) => ({
          ...image,
          image_url: supabase.storage
            .from(STORAGE_BUCKET)
            .getPublicUrl(image.image_path).data.publicUrl,
        })),
    }));
  },

  async getListingById(listingId) {
    const { data, error } = await supabase
      .from(LISTINGS_TABLE)
      .select(`
        *,
        images:game_account_listing_images (
          id,
          image_path,
          display_order
        )
      `)
      .eq("id", listingId)
      .single();

    if (error) throw error;

    return {
      ...data,
      images: (data.images || [])
        .sort((a, b) => a.display_order - b.display_order)
        .map((image) => ({
          ...image,
          image_url: supabase.storage
            .from(STORAGE_BUCKET)
            .getPublicUrl(image.image_path).data.publicUrl,
        })),
    };
  },

  async getMyListings(userId) {
    const { data, error } = await supabase
      .from(LISTINGS_TABLE)
      .select(`
        *,
        images:game_account_listing_images (
          id,
          image_path,
          display_order
        )
      `)
      .eq("seller_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    return (data || []).map((listing) => ({
      ...listing,
      images: (listing.images || [])
        .sort((a, b) => a.display_order - b.display_order)
        .map((image) => ({
          ...image,
          image_url: supabase.storage
            .from(STORAGE_BUCKET)
            .getPublicUrl(image.image_path).data.publicUrl,
        })),
    }));
  },

  async createListing({ userId, gameName, title, description, price, images }) {
    if (!userId) throw new Error("You must be signed in.");
    if (!gameName?.trim()) throw new Error("Game name is required.");
    if (!title?.trim()) throw new Error("Listing title is required.");
    if (!description?.trim()) throw new Error("Description is required.");

    const numericPrice = Number(price);

    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      throw new Error("Enter a valid listing price.");
    }

    if (!images?.length) {
      throw new Error("Upload at least one listing image.");
    }

    if (images.length > MAX_IMAGES) {
      throw new Error(`You can upload a maximum of ${MAX_IMAGES} images.`);
    }

    images.forEach(validateImage);

    const { data: listing, error } = await supabase
      .from(LISTINGS_TABLE)
      .insert({
        seller_id: userId,
        game_name: gameName.trim(),
        title: title.trim(),
        description: description.trim(),
        price: numericPrice,
        currency: "NGN",
        status: "active",
      })
      .select()
      .single();

    if (error) throw error;

    try {
      await uploadListingImages(images, userId, listing.id);
      return this.getListingById(listing.id);
    } catch (error) {
      await supabase
        .from(LISTINGS_TABLE)
        .delete()
        .eq("id", listing.id)
        .eq("seller_id", userId);

      throw error;
    }
  },

  async updateListing(listingId, userId, updates) {
    const allowedUpdates = {};

    if (updates.gameName !== undefined) {
      allowedUpdates.game_name = updates.gameName.trim();
    }

    if (updates.title !== undefined) {
      allowedUpdates.title = updates.title.trim();
    }

    if (updates.description !== undefined) {
      allowedUpdates.description = updates.description.trim();
    }

    if (updates.price !== undefined) {
      const price = Number(updates.price);

      if (!Number.isFinite(price) || price <= 0) {
        throw new Error("Enter a valid listing price.");
      }

      allowedUpdates.price = price;
    }

    allowedUpdates.updated_at = new Date().toISOString();

    const { data, error } = await supabase
      .from(LISTINGS_TABLE)
      .update(allowedUpdates)
      .eq("id", listingId)
      .eq("seller_id", userId)
      .select()
      .single();

    if (error) throw error;

    return data;
  },

  async updateListingStatus(listingId, userId, status) {
    const allowedStatuses = ["active", "sold", "unavailable"];

    if (!allowedStatuses.includes(status)) {
      throw new Error("Invalid listing status.");
    }

    const { data, error } = await supabase
      .from(LISTINGS_TABLE)
      .update({
        status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", listingId)
      .eq("seller_id", userId)
      .select()
      .single();

    if (error) throw error;

    return data;
  },

  async deleteListing(listingId, userId) {
    const { data: listing, error: fetchError } = await supabase
      .from(LISTINGS_TABLE)
      .select(`
        id,
        images:game_account_listing_images (image_path)
      `)
      .eq("id", listingId)
      .eq("seller_id", userId)
      .single();

    if (fetchError) throw fetchError;

    const paths = (listing.images || []).map((image) => image.image_path);

    const { error } = await supabase
      .from(LISTINGS_TABLE)
      .delete()
      .eq("id", listingId)
      .eq("seller_id", userId);

    if (error) throw error;

    if (paths.length) {
      const { error: storageError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .remove(paths);

      if (storageError) {
        console.error("Listing image cleanup failed:", storageError);
      }
    }

    return true;
  },

  async reportListing({ listingId, reporterId, reason, details = "" }) {
    if (!listingId || !reporterId || !reason?.trim()) {
      throw new Error("Please provide a report reason.");
    }

    const { data, error } = await supabase
      .from(REPORTS_TABLE)
      .insert({
        listing_id: listingId,
        reporter_id: reporterId,
        reason: reason.trim(),
        details: details.trim(),
      })
      .select()
      .single();

    if (error) throw error;

    return data;
  },
};
