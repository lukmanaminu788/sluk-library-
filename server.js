const express = require("express");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
    console.log("Server running on port " + PORT);
});

app.use(express.static("public"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
    res.sendFile(__dirname + "/public/login.html");
});

app.get("/", (req,res)=>{
    res.redirect("/login.html");
});

const DB = "db.json";

// ---------- SAFE LOAD ----------
function load(){
    if(!fs.existsSync(DB)){
        fs.writeFileSync(DB, "[]");
    }

    const data = fs.readFileSync(DB, "utf-8");

    if(!data || data.trim() === ""){
        return [];
    }

    try {
        return JSON.parse(data);
    } catch (err){
        console.log("DB corrupted, resetting...");
        fs.writeFileSync(DB, "[]");
        return [];
    }
}

// ---------- SAVE ----------
function save(data){
    fs.writeFileSync(DB, JSON.stringify(data, null, 2));
}

// ---------- LOGIN ----------
app.get("/api/login",(req,res)=>{
    const {user, pass} = req.query;

    if(user==="librarian@sluk" && pass==="librarian001"){
        return res.json({status:"ok"});
    }

    res.json({status:"fail"});
});

// ---------- BORROW ----------
app.get("/api/borrow",(req,res)=>{

try {

    const data = load();

    const {name, matric, book, phone, bdate, rdate} = req.query;

    if(!name || !matric || !book){
        return res.send("ERROR: missing fields");
    }

    const exists = data.find(x =>
        x.matric === matric &&
        x.book === book &&
        x.status === "Borrowed"
    );

    if(exists){
        return res.send("Already borrowed this book");
    }

    data.push({
        name,
        matric,
        book,
        phone,
        borrow_date: bdate,
        return_date: rdate,
        status: "Borrowed"
    });

    save(data);

    res.send("SUCCESS: Book Borrowed");

} catch(err){
    console.log(err);
    res.send("SERVER ERROR");
}

});

// ---------- RETURN ----------
app.get("/api/return",(req,res)=>{
    const data = load();
    const {matric} = req.query;

    let found = false;

    data.forEach(x=>{
        if(x.matric === matric && x.status === "Borrowed"){
            x.status = "Returned";
            found = true;
        }
    });

    save(data);

    if(found){
        res.json({status:"returned"});
    }else{
        res.json({status:"not_found"});
    }
});

// ---------- VIEW ----------
app.get("/api/view",(req,res)=>{
    res.json(load());
});

// ---------- SEARCH ----------
app.get("/api/search",(req,res)=>{
    const {matric} = req.query;
    const data = load().filter(x => x.matric === matric);
    res.json(data);
});

//------------DELETE-------------
app.get("/api/delete", (req, res) => {
    const matric = (req.query.matric || "").trim();

    let data = load();

    const before = data.length;

    data = data.filter(x => (x.matric || "").trim() !== matric);

    save(data);

    if (data.length === before) {
        return res.send("No record found");
    }

    res.send("Deleted successfully");
});
// ---------- START SERVER ----------
app.listen(3000,"0.0.0.0",()=>{
    console.log("Server running on port 3000");
});
