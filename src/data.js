/* Circle sample data - OWNER: Lead. Modules add their own collections via C.seedExtra.push(fn(db, rnd)). */
(function(){
'use strict';
C.SEED_VERSION = 'circle-3';
C.seedExtra = [];

C.seed = () => {
  let s = 42; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const pickN = (a, n) => { const c = a.slice(); const out = []; while (out.length < n && c.length) out.push(c.splice(Math.floor(rnd() * c.length), 1)[0]); return out; };
  const D = 864e5, H = 36e5, now = Date.now();

  const companies = [
    ['northwind','Northwind Labs','Software Development','Bengaluru, Karnataka','1,001-5,000','#0066CC','Developer platform for modern teams.'],
    ['kestrel','Kestrel Pay','Financial Services','Mumbai, Maharashtra','501-1,000','#1F7A8C','Payments infrastructure for India.'],
    ['lumen','Lumen Health','Hospitals and Health Care','Hyderabad, Telangana','5,001-10,000','#1E7B34','Connected care for 40 million patients.'],
    ['banyan','Banyan Logistics','Transportation and Logistics','Gurugram, Haryana','10,001+','#8E6E4B','Same-day freight across 900 cities.'],
    ['monsoon','Monsoon Studios','Media Production','Mumbai, Maharashtra','51-200','#8944AB','Stories made in India for the world.'],
    ['orbit','Orbit Cloud','IT Services and IT Consulting','Pune, Maharashtra','1,001-5,000','#5E5CE6','Cloud migration and managed services.'],
    ['saffron','Saffron Foods','Food and Beverage Services','Chennai, Tamil Nadu','201-500','#C93400','Regional kitchens, delivered.'],
    ['tidewater','Tidewater Bank','Banking','Mumbai, Maharashtra','10,001+','#0071A4','Banking for the next billion.'],
    ['vista','Vista Learning','E-Learning Providers','Bengaluru, Karnataka','201-500','#C2185B','Skills for every career stage.'],
    ['quanta','Quanta Motors','Motor Vehicle Manufacturing','Chennai, Tamil Nadu','5,001-10,000','#D70015','Electric two-wheelers built in India.'],
    ['peak','Peak Analytics','Business Consulting and Services','Bengaluru, Karnataka','51-200','#0071A4','Decision science for growth teams.'],
    ['indigo','Indigo Retail','Retail','Delhi, India','1,001-5,000','#3634A3','Omnichannel retail for Bharat.'],
  ].map(([id, name, industry, hq, size, color, tagline]) => ({ id, kind:'company', name, industry, hq, size, color, tagline,
    followers: Math.round(8000 + rnd() * 400000), website: 'https://' + id + '.example.com', founded: 2005 + Math.floor(rnd() * 17),
    about: name + ' is a ' + industry.toLowerCase() + ' company headquartered in ' + hq + '. ' + tagline + ' We hire for curiosity and care, and we build in the open.',
    specialties: pickN(['Cloud','Payments','AI','Design','Data','Logistics','Retail','Fintech','Healthcare','EV','Media','Learning','Security','Analytics'], 4) }));

  const first = ['Aarav','Diya','Rohan','Ananya','Vikram','Isha','Karan','Meera','Arjun','Priya','Nikhil','Sneha','Rahul','Kavya','Aditya','Neha','Siddharth','Pooja','Varun','Riya','Imran','Fatima','Joseph','Grace','Daniel','Sara','Omar','Lena','Marcus','Yuki','Tanvi','Harsh','Zoya','Kabir','Aisha','Dev','Nisha','Sameer','Tara','Ishaan'];
  const last = ['Shah','Iyer','Mehta','Reddy','Nair','Kapoor','Gupta','Menon','Rao','Sharma','Bose','Kulkarni','Das','Pillai','Verma','Joshi','Khan','Siddiqui','Thomas','Fernandes','Park','Kim','Ali','Fischer','Brown','Tanaka','Chawla','Bhatt','Mirza','Sethi'];
  const titles = ['Product Manager','Senior Software Engineer','Engineering Manager','Product Designer','Data Scientist','Talent Acquisition Lead','Account Executive','Head of Marketing','Founder & CEO','Staff Engineer','UX Researcher','Growth Lead','Sales Director','HR Business Partner','Frontend Engineer','Backend Engineer','DevOps Engineer','Business Analyst','Customer Success Manager','Chief Technology Officer'];
  const cities = ['Bengaluru, Karnataka','Mumbai, Maharashtra','Hyderabad, Telangana','Pune, Maharashtra','Delhi, India','Chennai, Tamil Nadu','Gurugram, Haryana','Singapore','London, United Kingdom','San Francisco, California'];
  const schools = ['IIT Bombay','IIT Madras','BITS Pilani','IIM Ahmedabad','IIM Bangalore','NIT Trichy','Delhi University','Manipal Institute of Technology','Christ University','VIT Vellore','ISB Hyderabad','Anna University'];
  const skillPool = ['Product Strategy','Roadmapping','SQL','Python','React','TypeScript','Node.js','System Design','Figma','User Research','A/B Testing','Data Analysis','Machine Learning','Go-to-Market','Stakeholder Management','Agile','Kubernetes','AWS','Recruiting','Negotiation','B2B Sales','Leadership','Communication','Analytics','Design Systems','Java','Go','Prompt Engineering','Excel','Public Speaking'];

  const mkExp = (title, compId, years) => {
    const out = []; let end = null;
    const comps = [compId, ...pickN(companies.filter(c => c.id !== compId).map(c => c.id), 2)];
    const ts = [title, pick(titles), pick(titles)];
    for (let i = 0; i < 1 + Math.floor(rnd() * 3); i++) {
      const dur = 1 + Math.floor(rnd() * 4); const start = new Date(); start.setFullYear(start.getFullYear() - (i === 0 ? dur : dur + 3 * i), Math.floor(rnd() * 12), 1);
      out.push({ id: 'ex' + i + Math.floor(rnd()*1e6), title: ts[i], company: comps[i], type: 'Full-time', start: start.getTime(), end: i === 0 ? null : end, location: pick(cities),
        desc: i === 0 ? 'Leading ' + pick(['platform','growth','payments','search','onboarding','checkout','analytics','mobile']) + ' work across a team of ' + (4 + Math.floor(rnd()*20)) + '. Shipped ' + (2 + Math.floor(rnd()*6)) + ' major launches this year.' : 'Owned delivery for ' + pick(['enterprise clients','the core app','internal tools','the data platform']) + '.' });
      end = start.getTime();
    }
    return out;
  };

  const users = [];
  const me = { id:'me', name:'Aarav Shah', headline:'Product Manager at Northwind Labs | Building developer tools | IIM Bangalore', title:'Product Manager', company:'northwind', location:'Bengaluru, Karnataka',
    about:'I build products developers love. Seven years across fintech, ed-tech and dev tools, from zero-to-one bets to scaling platforms used by millions. I care about crisp problem framing, fast feedback loops and teams that ship with craft.',
    openToWork:false, hiring:false, online:true, premium:true, followers: 2481, pronouns:'he/him', website:'https://aarav.example.com', creator:true,
    exp: mkExp('Product Manager','northwind',3), edu:[{ id:'ed1', school:'IIM Bangalore', degree:'MBA, Product and Strategy', start:2017, end:2019 },{ id:'ed2', school:'BITS Pilani', degree:'B.E. Computer Science', start:2012, end:2016 }],
    skills:[['Product Strategy',42],['Roadmapping',31],['SQL',18],['User Research',27],['A/B Testing',15],['Stakeholder Management',22],['Agile',12],['Prompt Engineering',9]].map(([name, n]) => ({ name, endorsements:n })),
    certs:[{ id:'ce1', name:'Certified Scrum Product Owner', org:'Scrum Alliance', year:2022 }],
    langs:[['English','Full professional'],['Hindi','Native or bilingual'],['Gujarati','Native or bilingual']],
    featured:['p_feat'], services:['Product strategy','Product management consulting'], viewers:0 };
  users.push(me);
  for (let i = 0; i < 48; i++) {
    const name = first[i % first.length] + ' ' + last[(i * 7 + 3) % last.length];
    const title = titles[i % titles.length]; const comp = companies[i % companies.length];
    users.push({ id:'u' + i, name, title, company: comp.id, location: pick(cities), headline: title + ' at ' + comp.name + (rnd() > .5 ? ' | ' + pick(['Ex-' + pick(companies).name, 'Mentor', 'Speaker', 'Angel investor', pick(schools)]) : ''),
      about: 'Working on ' + pick(['payments','AI products','hiring','design systems','growth','data platforms','developer experience','supply chain']) + ' at ' + comp.name + '. I write about what I learn along the way.',
      openToWork: rnd() < .15, hiring: title.match(/Talent|Founder|Manager|CTO|Director/) && rnd() < .5, online: rnd() < .3, premium: rnd() < .25, followers: Math.round(200 + rnd() * 30000), creator: rnd() < .2,
      exp: mkExp(title, comp.id, 3), edu:[{ id:'ed' + i, school: pick(schools), degree: pick(['B.Tech, Computer Science','MBA','B.Des','M.S. Data Science','B.Com','B.E. Electronics']), start: 2008 + Math.floor(rnd()*8), end: 2012 + Math.floor(rnd()*8) }],
      skills: pickN(skillPool, 6).map(n => ({ name:n, endorsements: Math.floor(rnd()*40) })), certs:[], langs:[['English','Full professional']], featured:[], yearsExp: 2 + Math.floor(rnd() * 15) });
  }

  const connections = [];
  users.slice(1, 30).forEach((u, i) => connections.push({ id:'c' + i, a:'me', b:u.id, createdAt: now - (i + 1) * 9 * D }));
  for (let i = 0; i < 120; i++) { const a = pick(users.slice(1)).id, b = pick(users.slice(1)).id; if (a !== b) connections.push({ id:'cx' + i, a, b, createdAt: now - rnd() * 400 * D }); }
  const invitations = users.slice(30, 37).map((u, i) => ({ id:'inv' + i, from:u.id, to:'me', note: i % 3 === 0 ? 'Hi Aarav, loved your talk on developer onboarding. Would be great to connect.' : '', createdAt: now - (i + 1) * 5 * H, status:'pending' }));
  invitations.push({ id:'inv_s1', from:'me', to:'u40', note:'', createdAt: now - 3 * D, status:'pending' }, { id:'inv_s2', from:'me', to:'u42', note:'Hi, fellow PM here.', createdAt: now - 6 * D, status:'pending' });
  const follows = companies.slice(0, 6).map((c, i) => ({ id:'f' + i, from:'me', to:c.id })).concat(users.slice(37, 41).map((u, i) => ({ id:'fu' + i, from:'me', to:u.id })));

  const postTexts = [
    'We just shipped usage-based billing to every customer. Six months, three rewrites, one very patient finance team. Biggest lesson: model the invoice first, then the product. #payments #productmanagement',
    'Hiring! Our design systems team is looking for a Senior Product Designer in Bengaluru. Hybrid, small team, big surface area. DM me or apply via the link in comments. #hiring #design',
    'Unpopular opinion: most roadmaps are wish lists with dates. Write the problem, the bet and the signal that tells you to stop. Dates come last.',
    'Three things I wish I knew before my first engineering manager role:\n\n1. Your calendar is the product now.\n2. Feedback delayed is feedback denied.\n3. Protect focus time like it is revenue.',
    'Proud to share that I have completed the Machine Learning in Production course. Next up: putting it to work on our fraud models. #learning #ml',
    'Our team crossed 10 million monthly active users this week. Thank you to every engineer who carried a pager so the rest of us could sleep.',
    'If your onboarding needs a tutorial, the onboarding is the bug. We cut our first-run flow from 9 steps to 3 and activation went up 41%.',
    'Spent the weekend at a hackathon in Pune. 300 builders, 62 demos, and the winner was a farmer-advisory voice bot in Marathi. India is building for India.',
    'Reminder for recruiters: a 2-line personalised note beats a 2-page template every single time.',
    'Today marks 5 years at ' + 'Banyan Logistics. Started as an analyst on the night shift, now leading network planning. Grateful.',
    'What is one metric your team tracks that nobody else in your company understands? Ours is "minutes to first value".',
    'Sharing slides from my talk on building trust in AI features. TL;DR: show your work, give users an undo, and never surprise them with an action they did not ask for.',
  ];
  const tags = ['productmanagement','hiring','design','ai','payments','leadership','learning','careers','startups','engineering'];
  const authors = ['u0','u1','u2','u3','u5','u8','u10','u12','u14','u18','u20','u22','u25','u27','u3','me','company:northwind','company:kestrel','u7','u9','u11','company:vista'];
  const posts = authors.map((a, i) => {
    const kinds = ['text','text','image','text','poll','text','doc','text','image','celebrate','text','article'];
    const kind = kinds[i % kinds.length];
    const p = { id:'p' + i, author:a, text: postTexts[i % postTexts.length], kind, createdAt: now - (i * 5 + 1) * H - rnd() * H, audience:'anyone',
      reactions:{}, reposts: Math.floor(rnd()*40), impressions: Math.floor(500 + rnd() * 40000), hashtags: pickN(tags, 2) };
    const types = ['like','celebrate','support','love','insightful','funny'];
    users.slice(1).forEach(u => { if (rnd() < .35) p.reactions[u.id] = pick(types.slice(0, rnd() < .7 ? 1 : 6)); });
    p.reactCountExtra = Math.floor(rnd() * 900);
    if (kind === 'image') p.media = { kind:'image', hue: Math.floor(rnd() * 360), caption: pick(['Team offsite, Coorg','Launch day','Hackathon demo stage','Our new office']) };
    if (kind === 'poll') p.poll = { q:'How does your team plan quarterly roadmaps?', options:[['Top-down OKRs',0],['Bottom-up bets',0],['Mix of both',0],['We do not',0]].map(([t]) => ({ t, v: Math.floor(rnd()*300) })), voted:null, endsAt: now + 3 * D };
    if (kind === 'doc') p.media = { kind:'doc', title:'Building trust in AI features', pages: 18 };
    if (kind === 'article') p.article = { title:'The quiet craft of product writing', minutes:7 };
    if (kind === 'celebrate') p.celebrate = { kind:'work-anniversary', label:'Celebrating 5 years' };
    return p;
  });
  posts.push({ id:'p_feat', author:'me', text:'How we cut time-to-first-deploy from 2 days to 11 minutes at Northwind. A thread on ruthless onboarding. #developerexperience #productmanagement', kind:'text', createdAt: now - 12 * D, audience:'anyone', reactions:{ u1:'insightful', u2:'like', u3:'celebrate', u4:'like' }, reactCountExtra:612, reposts:48, impressions: 48210, hashtags:['developerexperience','productmanagement'] });
  const comments = [];
  posts.forEach((p, i) => { const n = Math.floor(rnd() * 5); for (let k = 0; k < n; k++) comments.push({ id:'cm' + i + '_' + k, post:p.id, author: pick(users.slice(1)).id, parent:null,
    text: pick(['This is so true. Saving this.','Congratulations! Well deserved.','Great breakdown, thanks for sharing.','We saw the same thing when we redesigned our checkout.','Would love to read more on how you measured this.','Agree with point 2 especially.','Sharing with my team.']), createdAt: p.createdAt + (k + 1) * 40 * 60e3, likes: Math.floor(rnd()*30) }); });

  const conversations = []; const messages = [];
  const lines = [['Hey Aarav, are you free for a quick call this week?','Sure, Thursday 4 pm works.','Perfect, sending an invite.'],['Thanks for the referral!','Happy to help. How did the interview go?','Really well, final round next week.'],['Saw your post on onboarding, we are trying something similar.','Would love to compare notes.'],['Hi Aarav, I am a recruiter at Kestrel Pay. We have a Group PM role that looks like a great fit.','Thanks for reaching out. Could you share the JD?'],['Can you review my deck before Friday?','Yes, send it over.','Shared it on mail. Thanks a ton!']];
  users.slice(1, 13).forEach((u, i) => {
    const cid = 'cv' + i; const L = lines[i % lines.length]; let t = now - (i * 7 + 1) * H;
    conversations.push({ id:cid, members:['me', u.id], folder: i === 3 ? 'other' : 'focused', starred: i === 1, archived:false, unread: i < 3 ? 1 : 0, inmail: i === 3, title:null });
    L.forEach((text, k) => messages.push({ id: cid + 'm' + k, convo:cid, from: (k % 2 === 0) ? u.id : 'me', text, createdAt: t - (L.length - k) * 25 * 60e3, read: !(i < 3 && k === L.length - 1) }));
  });
  conversations.push({ id:'cvg', members:['me','u1','u2','u3'], folder:'focused', starred:false, archived:false, unread:0, title:'Launch crew' });
  messages.push({ id:'cvgm1', convo:'cvg', from:'u2', text:'Deploy is green. Monitoring for an hour.', createdAt: now - 26 * H, read:true });

  const notifications = [
    ['reaction','u2','reacted to your post','p_feat',2*H,'posts'],['comment','u5','commented on your post: "Would love to read more"','p_feat',4*H,'posts'],['view','u8','and 23 others viewed your profile',null,7*H,'all'],
    ['job','kestrel','Kestrel Pay is hiring a Group Product Manager. 12 of your connections work here.','j1',10*H,'jobs'],['mention','u12','mentioned you in a comment','p3',20*H,'mentions'],
    ['birthday','u14','Wish Kavya a happy birthday',null,30*H,'all'],['anniversary','u3','Celebrate Ananya on 3 years at Banyan Logistics',null,40*H,'all'],
    ['connection','u20','accepted your invitation',null,52*H,'all'],['search','me','You appeared in 64 searches this week',null,3*D,'all'],['job','orbit','Job alert: 8 new Product Manager jobs in Bengaluru',null,4*D,'jobs'],
    ['post','u0','posted: We just shipped usage-based billing...','p0',5*D,'all'],['reaction','u9','and 41 others reacted to your repost','p_feat',6*D,'posts'],
  ].map(([type, actor, text, ref, ago, kind], i) => ({ id:'n' + i, type, actor, text, ref, at: now - ago, kind, read: i > 4 }));

  const jobTitles = ['Group Product Manager','Senior Product Manager','Product Manager, Payments','Associate Product Manager','Senior Frontend Engineer','Staff Backend Engineer','Engineering Manager, Platform','Product Designer','Senior UX Researcher','Data Scientist, Growth','Machine Learning Engineer','Talent Acquisition Partner','Account Executive, Enterprise','Head of Product Marketing','DevOps Engineer','Business Analyst','Customer Success Lead','Technical Program Manager','Director of Engineering','Product Operations Manager'];
  const jobs = jobTitles.map((t, i) => { const c = companies[(i * 5) % companies.length];
    const sk = pickN(skillPool, 6);
    return { id:'j' + i, title:t, company:c.id, location: pick(cities.slice(0, 7)), workplace: pick(['On-site','Hybrid','Remote']), type: i % 7 === 3 ? 'Internship' : i % 9 === 4 ? 'Contract' : 'Full-time',
      level: t.match(/Senior|Staff|Lead|Head|Director|Group/) ? 'Mid-Senior level' : t.match(/Associate/) ? 'Entry level' : 'Associate',
      salary: [18,25,32,45,60][i % 5] * 1e5, salaryMax: [26,38,48,70,95][i % 5] * 1e5, applicants: Math.floor(rnd() * 300), easyApply: rnd() < .7, promoted: i % 6 === 0,
      postedAt: now - (i + 1) * 13 * H, poster: users.find(u => u.company === c.id && u.hiring)?.id || null, skills: sk,
      about: 'Join ' + c.name + ' to own a critical part of our ' + pick(['platform','customer experience','growth engine','data stack']) + '. You will work with engineering, design and business leaders to set direction and ship outcomes that matter.',
      resp: ['Define strategy and a crisp roadmap for your area','Partner with design and engineering from discovery to launch','Set success metrics and run experiments','Communicate clearly with leadership and customers'],
      quals: [(2 + i % 8) + '+ years of relevant experience','Strong written and verbal communication','Comfort with data: ' + sk.slice(0,2).join(', '),'Bias for action and ownership'],
      questions: [{ q:'How many years of experience do you have with ' + sk[0] + '?', type:'number' },{ q:'Are you comfortable working ' + 'from our ' + c.hq.split(',')[0] + ' office?', type:'yesno' }] }; });

  const db = { meta:{ version:C.SEED_VERSION, meId:'me', theme:'system', plan:'business', inmailCredits:15, createdAt: now },
    users, companies, connections, invitations, follows, posts, comments, conversations, messages, notifications, jobs,
    saved:[], applications:[{ id:'ap1', job:'j3', status:'applied', createdAt: now - 4 * D }, { id:'ap2', job:'j9', status:'interviewing', createdAt: now - 12 * D }],
    savedJobs:[{ id:'sj1', job:'j0', createdAt: now - D }, { id:'sj2', job:'j1', createdAt: now - 2 * D }], jobAlerts:[{ id:'ja1', q:'Product Manager', location:'Bengaluru, Karnataka', freq:'daily' }],
    profileViews: users.slice(2, 26).map((u, i) => ({ id:'pv' + i, viewer:u.id, at: now - i * 9 * H - rnd() * H })),
    hiddenPosts:[], audit:[] };
  C.seedExtra.forEach(fn => { try { fn(db, rnd, { pick, pickN, now, D, H, users, companies, skillPool, cities, schools }); } catch (e) { console.error('seedExtra', e); } });
  return db;
};
})();
