// Downloads the language and photo models during "npm install", so the server does
// not have to do it when it starts. A failure here never breaks the install:
// the server tries again later, and until then it uses the word lists and
// skips the check of what a photo shows.
const { loadModel } = require("../nlp/embeddings");
const { loadPhotoModel } = require("../vision/photoModel");

loadModel().then(model => {
    console.log(model ? "Language model ready." : "Language model skipped.");
});

loadPhotoModel().then(model => {
    console.log(model ? "Photo model ready." : "Photo model skipped.");
});
