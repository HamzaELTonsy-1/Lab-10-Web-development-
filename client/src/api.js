const configuredApiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000";
const API_URL = configuredApiUrl.replace(/\/$/, "");

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers
      }
    });
  } catch {
    throw new Error("Can't reach the API. Check that the backend is running and VITE_API_URL is correct.");
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status})`);
  }
  return data;
}

export const getTweets = () => request("/api/tweets");
export const createTweet = (tweet) => request("/api/tweets", {
  method: "POST",
  body: JSON.stringify(tweet)
});
export const toggleLike = (tweetId, viewerId) => request(`/api/tweets/${tweetId}/like`, {
  method: "POST",
  body: JSON.stringify({ viewerId })
});
export const deleteTweet = (tweetId, authorId) => request(
  `/api/tweets/${tweetId}?authorId=${encodeURIComponent(authorId)}`,
  { method: "DELETE" }
);
