const Task = require("../models/Task");

const defaultTasks = [
  {
    title: "Research 30 small businesses in Nairobi",
    summary: "Compile verified leads with contact details and short notes about their current digital presence.",
    budget: 2500,
    duration: "2 days",
    instructions: "Use the provided template, verify at least one phone or email, and keep notes concise."
  },
  {
    title: "Edit a short promo reel for social",
    summary: "Turn provided clips into a 30-45 second vertical promo video with captions and branded end card.",
    budget: 4000,
    duration: "3 days",
    instructions: "Export a mobile-first MP4, include captions, and attach the project source files."
  },
  {
    title: "Design a campaign poster pack",
    summary: "Create three static visual options for a client promo campaign using the provided brand assets.",
    budget: 3500,
    duration: "2 days",
    instructions: "Deliver editable source files and export web-ready JPG/PNG versions."
  }
];

const ensureSeedTasks = async () => {
  const count = await Task.countDocuments();
  if (count > 0) return;
  await Task.insertMany(defaultTasks);
};

module.exports = {
  ensureSeedTasks
};
