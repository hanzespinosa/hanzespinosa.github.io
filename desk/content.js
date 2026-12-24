// Everything the desk says lives here. The homepage (../index.html) keeps its own copy of the same lists.
window.SITE=(()=>{
const name="Hanz Espinosa";
// Contact: [label, text, link]
const contact=[
  ["Email","hanz.gabriel.espinosa@student.ateneo.edu","mailto:hanz.gabriel.espinosa@student.ateneo.edu"],
  ["GitHub","github.com/hanzespinosa","https://github.com/hanzespinosa"],
  ["LinkedIn","linkedin.com/in/hanzespinosa","https://www.linkedin.com/in/hanzespinosa"]
];
// Research: [title, authors, venue, year, link, date the link goes live (optional)]
const rs=[
  ["A Distributed Community of Inquiry Perspective of AI-Educational Tensions in Filipino Student-Centered Subreddits",
   "Hanz Gabriel Espinosa, Yuri Agustine Barroga, Michaela Elaine Valenzuela, Reese Anne San Pascual, Avy Gabrielle Pareja, Raphael Gonda, Ryan Ebardo",
   "34th International Conference on Computers in Education (ICCE 2026)","2026",
   "https://icce2026.csse.canterbury.ac.nz/proceedings/","2027-01-05"],
  ["A Longitudinal Topic Modeling Analysis of the Thematic Salience and Structural Discourse from Filipino Student-Centered Reddit Communities on Generative AI in Education",
   "Hanz Gabriel L. Espinosa, Yuri Agustine B. Barroga, Michaela Elaine Valenzuela, Reese Anne S. San Pascual, Avy Gabrielle D.C. Pareja, Ryan A. Ebardo",
   "DLSU Research Congress, Vol. 14","2026",
   "https://animorepository.dlsu.edu.ph/researchcongress/vol14/iss7/2/"],
  ["Challenging the Constant: A Video-Analysis of Frictionless Assumptions Towards Validating Newton's Second Law",
   "Hanz Gabriel L. Espinosa, Josh Caleb B. Aggabao, Kassandra Claveria Calauad, Daniel Caleb Arquiza",
   "DLSU Senior High School Research Congress Conference Proceedings, Vol. 6","2026",
   "https://animorepository.dlsu.edu.ph/dlsushsresconproceedings/vol6/iss5/2/"]
];
const isLive=p=>!p[5]||Date.now()>=new Date(p[5]+'T00:00');
// Timeline link to a paper: opens its page, or the Research section until that page is up.
const paper=(p,name)=>`<a href="${isLive(p)?p[4]+'" target="_blank" rel="noopener':'#research'}">Paper: ${name}</a>`;

// Timeline: [year, month (0 = year only), lines of text, done | plan]
const tl=[
  [2021,0,["Post-pandemic","Took math seriously"],"done"],
  [2021,8,["Engineering Mathematics Elective","Chased more math"],"done"],
  [2022,2,["STAP for Math","Taught circle theorems and their proofs :)"],"done"],
  [2023,8,["Accepted into DLSU STEM","Wanted to study CS"],"done"],
  [2026,4,["Accepted into ADMU AMDSc","Dropped pure math at DLSU","Want to become a researcher"],"done"],
  [2026,6,[paper(rs[2],"Tracking Newton’s 2nd Law"),"DLSU Senior High School Research Congress"],"done"],
  [2026,6,[paper(rs[1],"Topic modeling Filipino student subreddits"),"DLSU Research Congress"],"done"],
  [2026,12,[paper(rs[0],"Topic model educational implications"),"ICCE 2026, Christchurch"],"done"],
  [2030,0,["Graduate with a BS in Applied Mathematics","Ateneo de Manila University"],"plan"],
  [2031,0,["Master in Data Science","Ateneo de Manila University"],"plan"]
];
// The video that plays on the laptop: YouTube id, start time in seconds, title.
const video={id:"T0uMdTgH9EY",start:10,title:"minecraft fun"};
return {name,contact,rs,tl,isLive,video};
})();
