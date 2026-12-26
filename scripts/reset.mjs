const response = await fetch("http://127.0.0.1:5174/api/reset", {
  method: "POST",
});
if (!response.ok) throw Error("Start the local desk before resetting");
console.log("Seed restored. Refresh open tabs.");
