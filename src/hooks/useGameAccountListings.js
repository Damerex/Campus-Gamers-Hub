
import { useCallback, useEffect, useState } from "react";
import { gameAccountListingService } from "../services/gameAccountListingService";

export function useGameAccountListings(userId) {
  const [listings, setListings] = useState([]);
  const [myListings, setMyListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refreshListings = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [activeListings, sellerListings] = await Promise.all([
        gameAccountListingService.getActiveListings(),
        userId
          ? gameAccountListingService.getMyListings(userId)
          : Promise.resolve([]),
      ]);

      setListings(activeListings);
      setMyListings(sellerListings);
    } catch (err) {
      console.error("Marketplace loading failed:", err);
      setError(err.message || "Unable to load marketplace listings.");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    refreshListings();
  }, [refreshListings]);

  const createListing = async (listingData) => {
    const listing = await gameAccountListingService.createListing({
      ...listingData,
      userId,
    });

    await refreshListings();
    return listing;
  };

  const updateListing = async (listingId, updates) => {
    const listing = await gameAccountListingService.updateListing(
      listingId,
      userId,
      updates,
    );

    await refreshListings();
    return listing;
  };

  const updateListingStatus = async (listingId, status) => {
    const listing = await gameAccountListingService.updateListingStatus(
      listingId,
      userId,
      status,
    );

    await refreshListings();
    return listing;
  };

  const deleteListing = async (listingId) => {
    await gameAccountListingService.deleteListing(listingId, userId);
    await refreshListings();
  };

  return {
    listings,
    myListings,
    loading,
    error,
    refreshListings,
    createListing,
    updateListing,
    updateListingStatus,
    deleteListing,
  };
}
