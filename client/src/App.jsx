import { useEffect, useState } from "react";
import { createTweet, deleteTweet, getTweets, toggleLike } from "./api.js";

const USER_ID_KEY = "mini-twitter-user-id";

function getUserId() {
  let id = localStorage.getItem(USER_ID_KEY);
  if (!id) {
    id = `user-${Date.now()}`;
    localStorage.setItem(USER_ID_KEY, id);
  }
  return id;
}

function formatDate(value) {
  return new Date(value).toLocaleString();
}

export default function App() {
  const [userId] = useState(getUserId);
  const [tweets, setTweets] = useState([]);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  async function loadTweets() {
    try {
      setMessage("");
      const data = await getTweets();
      setTweets(data);
    } catch (error) {
      setMessage(error.message || "Could not load tweets.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTweets();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    const text = content.trim();
    if (!text) return;

    try {
      const newTweet = await createTweet({
        authorId: userId,
        authorName: "You",
        handle: "you",
        content: text
      });
      setTweets((current) => [newTweet, ...current]);
      setContent("");
      setMessage("");
    } catch (error) {
      setMessage(error.message || "Could not publish your tweet.");
    }
  }

  async function handleLike(tweet) {
    try {
      const updatedTweet = await toggleLike(tweet._id, userId);
      setTweets((current) => current.map((item) =>
        item._id === updatedTweet._id ? updatedTweet : item
      ));
    } catch (error) {
      setMessage(error.message || "Could not like this tweet.");
    }
  }

  async function handleDelete(tweet) {
    if (!window.confirm("Delete this tweet?")) return;
    try {
      await deleteTweet(tweet._id, userId);
      setTweets((current) => current.filter((item) => item._id !== tweet._id));
    } catch (error) {
      setMessage(error.message || "Could not delete this tweet.");
    }
  }

  return (
    <main className="app">
      <header className="header">
        <div>
          <h1>Mini Twitter</h1>
          <p>Share what's on your mind.</p>
        </div>
        <button className="refresh-button" onClick={loadTweets}>Refresh</button>
      </header>

      <form className="compose" onSubmit={handleSubmit}>
        <label htmlFor="tweet">Write a tweet</label>
        <textarea
          id="tweet"
          value={content}
          onChange={(event) => setContent(event.target.value.slice(0, 280))}
          placeholder="What's happening?"
          maxLength={280}
          rows={3}
        />
        <div className="compose-footer">
          <span>{content.length}/280</span>
          <button type="submit" disabled={!content.trim()}>Tweet</button>
        </div>
      </form>

      {message && <p className="message">{message}</p>}

      <section className="feed">
        <h2>Latest tweets</h2>
        {loading ? (
          <p className="empty">Loading tweets...</p>
        ) : tweets.length === 0 ? (
          <p className="empty">No tweets yet. Write the first one!</p>
        ) : (
          tweets.map((tweet) => {
            const liked = tweet.likedBy?.includes(userId);
            const likes = tweet.likes ?? tweet.likedBy?.length ?? 0;
            const isMine = tweet.authorId === userId;

            return (
              <article className="tweet" key={tweet._id}>
                <div className="tweet-heading">
                  <strong>{tweet.authorName || "Someone"}</strong>
                  <span>@{tweet.handle || "user"}</span>
                  <time>{formatDate(tweet.createdAt)}</time>
                </div>
                <p className="tweet-content">{tweet.content}</p>
                <div className="tweet-actions">
                  <button
                    className={liked ? "liked" : ""}
                    onClick={() => handleLike(tweet)}
                  >
                    ♥ {likes}
                  </button>
                  {isMine && (
                    <button className="delete-button" onClick={() => handleDelete(tweet)}>
                      Delete
                    </button>
                  )}
                </div>
              </article>
            );
          })
        )}
      </section>
    </main>
  );
}
