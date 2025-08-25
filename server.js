// const express = require("express");
// const bcrypt = require("bcrypt");
// const db = require("./db");
// const dotenv = require("dotenv");
// const nodemailer = require("nodemailer");
// const cors = require("cors");

// dotenv.config();

// const app = express();
// app.use(express.json());

// app.use(
//   cors({
//     origin: "http://localhost:5173",
//     methods: ["GET", "POST"],
//     allowedHeaders: ["Content-Type"],
//   })
// );

// // ===== USER REGISTRATION =====
// app.post("/api/register", async (req, res) => {
//   const {
//     name,
//     email,
//     password,
//     role = "client",
//     security_question,
//     security_answer,
//   } = req.body;
//   if (!name || !email || !password || !role) {
//     return res.status(400).json({ message: "Required fields are missing" });
//   }

//   try {
//     const hashedPassword = await bcrypt.hash(password, 10);
//     const hashedAnswer = security_answer
//       ? await bcrypt.hash(security_answer, 10)
//       : null;
//     const sql = `
//       INSERT INTO auth_users_logins (username, password_hash, email, role, security_question, security_answer)
//       VALUES (?, ?, ?, ?, ?, ?)
//     `;
//     db.query(
//       sql,
//       [name, hashedPassword, email, role, security_question, hashedAnswer],
//       (err) => {
//         if (err) {
//           console.error("DB register error:", err);
//           return res.status(500).json({ message: "Database error" });
//         }
//         res.json({ message: "Registration successful" });
//       }
//     );
//   } catch (e) {
//     console.error("Register server error:", e);
//     res.status(500).json({ message: "Server error" });
//   }
// });

// // ===== USER LOGIN =====
// app.post("/api/login", (req, res) => {
//   const { email, password, role } = req.body;
//   if (!email || !password) {
//     return res.status(400).json({ message: "Email and password are required" });
//   }

//   let sql = "SELECT * FROM auth_users_logins WHERE email = ?";
//   const params = [email];
//   if (role) {
//     sql += " AND role = ?";
//     params.push(role);
//   }
//   sql += " LIMIT 1";

//   db.query(sql, params, async (err, results) => {
//     if (err) {
//       console.error("DB login error:", err);
//       return res.status(500).json({ message: "Database error" });
//     }
//     if (results.length === 0) {
//       return res.status(401).json({ message: "Invalid email or password" });
//     }

//     const user = results[0];
//     const isMatch = await bcrypt.compare(password, user.password_hash);
//     if (!isMatch) {
//       return res.status(401).json({ message: "Invalid email or password" });
//     }

//     res.json({ message: "Login successful" });
//   });
// });

// // ===== FORGOT PASSWORD =====
// app.post("/api/forgot-password", (req, res) => {
//   const { email, role } = req.body;
//   console.log("Forgot Password Request:", { email, role }); // Debug log
//   if (!email) return res.status(400).json({ message: "Email is required" });

//   let findSql = "SELECT id FROM auth_users_logins WHERE email = ?";
//   const findParams = [email.trim()];
//   if (role) {
//     findSql += " AND role = ?";
//     findParams.push(role);
//   }

//   db.query(findSql, findParams, (findErr, findRows) => {
//     if (findErr) {
//       console.error("DB find user error:", findErr);
//       return res
//         .status(500)
//         .json({ message: "Database error during user lookup" });
//     }
//     if (findRows.length === 0) {
//       console.log("User not found for email:", email, "role:", role);
//       return res.status(404).json({ message: "User not found" });
//     }

//     const otp = Math.floor(100000 + Math.random() * 900000).toString();
//     console.log("Generated OTP:", otp); // Debug log

//     let updateSql = `
//       UPDATE auth_users_logins
//       SET otp_code = ?, otp_expires = DATE_ADD(NOW(), INTERVAL 80 SECOND), reset_requested = 1
//       WHERE email = ?
//     `;
//     const updateParams = [otp, email.trim()];
//     if (role) {
//       updateSql += " AND role = ?";
//       updateParams.push(role);
//     }

//     db.query(updateSql, updateParams, (updErr, updRes) => {
//       if (updErr) {
//         console.error("DB set OTP error:", updErr);
//         return res
//           .status(500)
//           .json({ message: "Database error during OTP update" });
//       }
//       console.log(
//         `OTP update affected rows: ${updRes.affectedRows}, email: ${email}, role: ${role}`
//       );
//       if (updRes.affectedRows === 0) {
//         console.warn("No rows updated for email:", email, "role:", role);
//         return res
//           .status(404)
//           .json({ message: "User not found during OTP update" });
//       }

//       // Send email
//       const transporter = nodemailer.createTransport({
//         host: process.env.MAIL_HOST,
//         port: process.env.MAIL_PORT,
//         secure: false,
//         auth: {
//           user: process.env.MAIL_USER,
//           pass: process.env.MAIL_PASS,
//         },
//       });

//       transporter
//         .sendMail({
//           from: `"Tekfinotax Support" <${process.env.MAIL_USER}>`,
//           to: email,
//           subject: "🔐 Tekfinotax Password Reset OTP",
//           html: `
//             <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #ddd; border-radius: 8px; overflow: hidden; background: #ffffff;">
//               <div style="background: linear-gradient(90deg, #004aad, #0077ff); padding: 16px; color: white; text-align: center;">
//                 <h1 style="margin: 0;">Tekfinotax</h1>
//                 <p style="margin: 4px 0; font-size: 14px;">Secure Password Reset</p>
//               </div>
//               <div style="padding: 24px; text-align: center;">
//                 <p style="font-size: 16px; color: #333;">We received a request to reset your password.</p>
//                 <p style="font-size: 15px; color: #555;">Use the following One-Time Password (OTP) to reset it. This code will expire in <strong>80 seconds</strong>.</p>
//                 <div style="margin: 20px 0; padding: 15px; background: #f7f7f7; display: inline-block; border-radius: 6px;">
//                   <span style="font-size: 28px; letter-spacing: 4px; font-weight: bold; color: #004aad;">${otp}</span>
//                 </div>
//                 <p style="font-size: 13px; color: #777;">If you did not request this, please ignore this email or contact Tekfinotax Support immediately.</p>
//               </div>
//               <div style="background: #f1f1f1; padding: 12px; text-align: center; font-size: 12px; color: #666;">
//                 © ${new Date().getFullYear()} Tekfinotax Pvt. Ltd. | All Rights Reserved
//               </div>
//             </div>`,
//         })
//         .then(() => {
//           res.json({ message: "OTP sent successfully" });
//         })
//         .catch((mailErr) => {
//           console.error("Mail error:", mailErr);
//           res.status(500).json({ message: "Failed to send OTP" });
//         });
//     });
//   });
// });

// // ===== VERIFY SECURITY QUESTION =====
// app.post("/api/verify-security", async (req, res) => {
//   const { email, question, answer, role } = req.body;
//   if (!email || !question || !answer) {
//     return res
//       .status(400)
//       .json({ message: "Email, question, and answer are required" });
//   }

//   let sql = "SELECT * FROM auth_users_logins WHERE email = ?";
//   const params = [email.trim()];
//   if (role) {
//     sql += " AND role = ?";
//     params.push(role);
//   }
//   sql += " LIMIT 1";

//   db.query(sql, params, async (err, results) => {
//     if (err) {
//       console.error("DB verify security error:", err);
//       return res.status(500).json({ message: "Database error" });
//     }
//     if (results.length === 0) {
//       return res.status(404).json({ message: "User not found" });
//     }

//     const user = results[0];
//     if (user.security_question !== question) {
//       return res.status(400).json({ message: "Invalid security question" });
//     }

//     const isMatch = await bcrypt.compare(answer, user.security_answer);
//     if (!isMatch) {
//       return res.status(400).json({ message: "Invalid security answer" });
//     }

//     let updateSql = `
//       UPDATE auth_users_logins
//       SET otp_code = NULL, otp_expires = DATE_ADD(NOW(), INTERVAL 80 SECOND), reset_requested = 1
//       WHERE email = ?
//     `;
//     const updateParams = [email.trim()];
//     if (role) {
//       updateSql += " AND role = ?";
//       updateParams.push(role);
//     }

//     db.query(updateSql, updateParams, (updErr, updRes) => {
//       if (updErr) {
//         console.error("DB set security reset error:", updErr);
//         return res.status(500).json({ message: "Database error" });
//       }
//       console.log(`Security update affected rows: ${updRes.affectedRows}`);
//       if (updRes.affectedRows === 0) {
//         return res.status(404).json({ message: "User not found" });
//       }
//       res.json({ message: "Security verification successful" });
//     });
//   });
// });

// // ===== RESET PASSWORD =====
// app.post("/api/reset-password", async (req, res) => {
//   const { email, otp, password, role } = req.body;
//   console.log("Reset Password Request:", { email, otp, role }); // Debug log
//   if (!email || !password) {
//     return res
//       .status(400)
//       .json({ message: "Email and new password are required" });
//   }

//   let getSql = `
//     SELECT id, otp_code, otp_expires, reset_requested
//     FROM auth_users_logins
//     WHERE email = ?
//   `;
//   const getParams = [email.trim()];
//   if (role) {
//     getSql += " AND role = ?";
//     getParams.push(role);
//   }
//   getSql += " LIMIT 1";

//   db.query(getSql, getParams, async (getErr, rows) => {
//     if (getErr) {
//       console.error("DB get OTP error:", getErr);
//       return res
//         .status(500)
//         .json({ message: "Database error during user lookup" });
//     }
//     if (rows.length === 0) {
//       console.log("User not found for email:", email, "role:", role);
//       return res.status(404).json({ message: "User not found" });
//     }

//     const user = rows[0];
//     console.log("User data:", {
//       id: user.id,
//       otp_code: user.otp_code,
//       otp_expires: user.otp_expires,
//       reset_requested: user.reset_requested,
//     }); // Debug log

//     if (!user.reset_requested || !user.otp_expires) {
//       console.log("No reset requested for user:", email);
//       return res.status(400).json({ message: "No active reset request found" });
//     }

//     const now = new Date();
//     const expiresAt = new Date(user.otp_expires);

//     if (otp) {
//       if (otp !== user.otp_code) {
//         console.log("Invalid OTP provided:", otp, "expected:", user.otp_code);
//         return res
//           .status(400)
//           .json({
//             message: `Invalid OTP. Expected: ${user.otp_code}, Received: ${otp}`,
//           });
//       }
//     } else {
//       if (user.otp_code !== null) {
//         console.log("OTP required but not provided");
//         return res.status(400).json({ message: "OTP required for this reset" });
//       }
//     }

//     if (now > expiresAt) {
//       console.log("Reset link expired for user:", email);
//       return res.status(400).json({ message: "Reset link expired" });
//     }

//     try {
//       const hashedPassword = await bcrypt.hash(password, 10);
//       let updSql = `
//         UPDATE auth_users_logins
//         SET password_hash = ?, otp_code = NULL, otp_expires = NULL, reset_requested = 0
//         WHERE email = ?
//       `;
//       const updParams = [hashedPassword, email.trim()];
//       if (role) {
//         updSql += " AND role = ?";
//         updParams.push(role);
//       }

//       db.query(updSql, updParams, (updErr2, updRes2) => {
//         if (updErr2) {
//           console.error("DB reset password error:", updErr2);
//           return res
//             .status(500)
//             .json({ message: "Database error during password update" });
//         }
//         console.log(
//           `Reset update affected rows: ${updRes2.affectedRows}, email: ${email}, role: ${role}`
//         );
//         if (updRes2.affectedRows === 0) {
//           console.log("No rows updated for email:", email, "role:", role);
//           return res
//             .status(404)
//             .json({ message: "User not found during password update" });
//         }
//         res.json({ message: "Password updated successfully" });
//       });
//     } catch (e) {
//       console.error("Reset password server error:", e);
//       res.status(500).json({ message: "Server error during password hashing" });
//     }
//   });
// });

// app.listen(process.env.PORT, () =>
//   console.log(`🚀 Server running on port ${process.env.PORT}`)
// );


const express = require("express");
const bcrypt = require("bcrypt");
const db = require("./db");
const dotenv = require("dotenv");
const nodemailer = require("nodemailer");
const cors = require("cors");

dotenv.config();

const app = express();
app.use(express.json());

app.use(
  cors({
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type"],
  })
);

// Middleware to ensure JSON responses
app.use((err, req, res, next) => {
  console.error("Server error:", err);
  res.status(500).json({ message: "Internal server error" });
});

// ===== USER REGISTRATION =====
app.post("/api/register", async (req, res) => {
  const {
    name,
    email,
    password,
    role = "client",
    security_question,
    security_answer,
  } = req.body;
  if (!name || !email || !password || !role) {
    return res.status(400).json({ message: "Required fields are missing" });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const hashedAnswer = security_answer
      ? await bcrypt.hash(security_answer, 10)
      : null;
    const sql = `
      INSERT INTO auth_users_logins (username, password_hash, email, role, security_question, security_answer)
      VALUES (?, ?, ?, ?, ?, ?)
    `;
    db.query(
      sql,
      [name, hashedPassword, email, role, security_question, hashedAnswer],
      (err) => {
        if (err) {
          console.error("DB register error:", err);
          return res.status(500).json({ message: "Database error" });
        }
        res.json({ message: "Registration successful" });
      }
    );
  } catch (e) {
    console.error("Register server error:", e);
    res.status(500).json({ message: "Server error" });
  }
});

// ===== USER LOGIN =====
app.post("/api/login", (req, res) => {
  const { email, password, role } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  let sql = "SELECT * FROM auth_users_logins WHERE email = ?";
  const params = [email];
  if (role) {
    sql += " AND role = ?";
    params.push(role);
  }
  sql += " LIMIT 1";

  db.query(sql, params, async (err, results) => {
    if (err) {
      console.error("DB login error:", err);
      return res.status(500).json({ message: "Database error" });
    }
    if (results.length === 0) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const user = results[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    res.json({ message: "Login successful" });
  });
});

// ===== FORGOT PASSWORD =====
app.post("/api/forgot-password", (req, res) => {
  const { email, role } = req.body;
  console.log("Forgot Password Request:", { email, role });
  if (!email) return res.status(400).json({ message: "Email is required" });

  let findSql = "SELECT id FROM auth_users_logins WHERE email = ?";
  const findParams = [email.trim()];
  if (role) {
    findSql += " AND role = ?";
    findParams.push(role);
  }

  db.query(findSql, findParams, (findErr, findRows) => {
    if (findErr) {
      console.error("DB find user error:", findErr);
      return res
        .status(500)
        .json({ message: "Database error during user lookup" });
    }
    if (findRows.length === 0) {
      console.log("User not found for email:", email, "role:", role);
      return res.status(404).json({ message: "User not found" });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    console.log("Generated OTP:", otp);

    let updateSql = `
      UPDATE auth_users_logins
      SET otp_code = ?, otp_expires = DATE_ADD(NOW(), INTERVAL 80 SECOND), reset_requested = 1
      WHERE email = ?
    `;
    const updateParams = [otp, email.trim()];
    if (role) {
      updateSql += " AND role = ?";
      updateParams.push(role);
    }

    db.query(updateSql, updateParams, (updErr, updRes) => {
      if (updErr) {
        console.error("DB set OTP error:", updErr);
        return res
          .status(500)
          .json({ message: "Database error during OTP update" });
      }
      console.log(
        `OTP update affected rows: ${updRes.affectedRows}, email: ${email}, role: ${role}`
      );
      if (updRes.affectedRows === 0) {
        console.warn("No rows updated for email:", email, "role:", role);
        return res
          .status(404)
          .json({ message: "User not found during OTP update" });
      }

      const transporter = nodemailer.createTransport({
        host: process.env.MAIL_HOST,
        port: process.env.MAIL_PORT,
        secure: false,
        auth: {
          user: process.env.MAIL_USER,
          pass: process.env.MAIL_PASS,
        },
      });

      transporter
        .sendMail({
          from: `"Tekfinotax Support" <${process.env.MAIL_USER}>`,
          to: email,
          subject: "🔐 Tekfinotax Password Reset OTP",
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #ddd; border-radius: 8px; overflow: hidden; background: #ffffff;">
              <div style="background: linear-gradient(90deg, #004aad, #0077ff); padding: 16px; color: white; text-align: center;">
                <h1 style="margin: 0;">Tekfinotax</h1>
                <p style="margin: 4px 0; font-size: 14px;">Secure Password Reset</p>
              </div>
              <div style="padding: 24px; text-align: center;">
                <p style="font-size: 16px; color: #333;">We received a request to reset your password.</p>
                <p style="font-size: 15px; color: #555;">Use the following One-Time Password (OTP) to reset it. This code will expire in <strong>80 seconds</strong>.</p>
                <div style="margin: 20px 0; padding: 15px; background: #f7f7f7; display: inline-block; border-radius: 6px;">
                  <span style="font-size: 28px; letter-spacing: 4px; font-weight: bold; color: #004aad;">${otp}</span>
                </div>
                <p style="font-size: 13px; color: #777;">If you did not request this, please ignore this email or contact Tekfinotax Support immediately.</p>
              </div>
              <div style="background: #f1f1f1; padding: 12px; text-align: center; font-size: 12px; color: #666;">
                © ${new Date().getFullYear()} Tekfinotax Pvt. Ltd. | All Rights Reserved
              </div>
            </div>`,
        })
        .then(() => {
          res.json({ message: "OTP sent successfully" });
        })
        .catch((mailErr) => {
          console.error("Mail error:", mailErr);
          res.status(500).json({ message: "Failed to send OTP" });
        });
    });
  });
});

// ===== VERIFY SECURITY QUESTION =====
app.post("/api/verify-security", async (req, res) => {
  const { email, question, answer, role } = req.body;
  if (!email || !question || !answer) {
    return res
      .status(400)
      .json({ message: "Email, question, and answer are required" });
  }

  let sql = "SELECT * FROM auth_users_logins WHERE email = ?";
  const params = [email.trim()];
  if (role) {
    sql += " AND role = ?";
    params.push(role);
  }
  sql += " LIMIT 1";

  db.query(sql, params, async (err, results) => {
    if (err) {
      console.error("DB verify security error:", err);
      return res.status(500).json({ message: "Database error" });
    }
    if (results.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    const user = results[0];
    if (user.security_question !== question) {
      return res.status(400).json({ message: "Invalid security question" });
    }

    const isMatch = await bcrypt.compare(answer, user.security_answer);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid security answer" });
    }

    let updateSql = `
      UPDATE auth_users_logins
      SET otp_code = NULL, otp_expires = DATE_ADD(NOW(), INTERVAL 80 SECOND), reset_requested = 1
      WHERE email = ?
    `;
    const updateParams = [email.trim()];
    if (role) {
      updateSql += " AND role = ?";
      updateParams.push(role);
    }

    db.query(updateSql, updateParams, (updErr, updRes) => {
      if (updErr) {
        console.error("DB set security reset error:", updErr);
        return res.status(500).json({ message: "Database error" });
      }
      console.log(`Security update affected rows: ${updRes.affectedRows}`);
      if (updRes.affectedRows === 0) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json({ message: "Security verification successful" });
    });
  });
});

// ===== RESET PASSWORD =====
app.post("/api/reset-password", async (req, res) => {
  const { email, otp, password, role } = req.body;
  console.log("Reset Password Request:", { email, otp, role });
  if (!email || !password) {
    return res
      .status(400)
      .json({ message: "Email and new password are required" });
  }

  let getSql = `
    SELECT id, otp_code, otp_expires, reset_requested
    FROM auth_users_logins
    WHERE email = ?
  `;
  const getParams = [email.trim()];
  if (role) {
    getSql += " AND role = ?";
    getParams.push(role);
  }
  getSql += " LIMIT 1";

  db.query(getSql, getParams, async (getErr, rows) => {
    if (getErr) {
      console.error("DB get OTP error:", getErr);
      return res
        .status(500)
        .json({ message: "Database error during user lookup" });
    }
    if (rows.length === 0) {
      console.log("User not found for email:", email, "role:", role);
      return res.status(404).json({ message: "User not found" });
    }

    const user = rows[0];
    console.log("User data:", {
      id: user.id,
      otp_code: user.otp_code,
      otp_expires: user.otp_expires,
      reset_requested: user.reset_requested,
    });

    if (!user.reset_requested || !user.otp_expires) {
      console.log("No reset requested for user:", email);
      return res.status(400).json({ message: "No active reset request found" });
    }

    const now = new Date();
    const expiresAt = new Date(user.otp_expires);

    if (otp) {
      if (otp !== user.otp_code) {
        console.log("Invalid OTP provided:", otp, "expected:", user.otp_code);
        return res
          .status(400)
          .json({
            message: `Invalid OTP. Expected: ${user.otp_code}, Received: ${otp}`,
          });
      }
    } else {
      if (user.otp_code !== null) {
        console.log("OTP required but not provided");
        return res.status(400).json({ message: "OTP required for this reset" });
      }
    }

    if (now > expiresAt) {
      console.log("Reset link expired for user:", email);
      return res.status(400).json({ message: "Reset link expired" });
    }

    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      let updSql = `
        UPDATE auth_users_logins
        SET password_hash = ?, otp_code = NULL, otp_expires = NULL, reset_requested = 0
        WHERE email = ?
      `;
      const updParams = [hashedPassword, email.trim()];
      if (role) {
        updSql += " AND role = ?";
        updParams.push(role);
      }

      db.query(updSql, updParams, (updErr2, updRes2) => {
        if (updErr2) {
          console.error("DB reset password error:", updErr2);
          return res
            .status(500)
            .json({ message: "Database error during password update" });
        }
        consoles.log(
          `Reset update affected rows: ${updRes2.affectedRows}, email: ${email}, role: ${role}`
        );
        if (updRes2.affectedRows === 0) {
          console.log("No rows updated for email:", email, "role:", role);
          return res
            .status(404)
            .json({ message: "User not found during password update" });
        }
        res.json({ message: "Password updated successfully" });
      });
    } catch (e) {
      console.error("Reset password server error:", e);
      res.status(500).json({ message: "Server error during password hashing" });
    }
  });
});

// ===== CONTACT FORM SUBMISSION =====
app.post("/api/contact", (req, res) => {
  const { name, email, message } = req.body;
  console.log("Contact Form Submission:", { name, email, message });
  if (!name || !email || !message) {
    return res.status(400).json({ message: "Name, email, and message are required" });
  }

  const sql = `
    INSERT INTO contact_submission (contact_name, email, contact_message, contact_submitted_at)
    VALUES (?, ?, ?, NOW())
  `;
  const params = [name.trim(), email.trim(), message.trim()];

  db.query(sql, params, (err, result) => {
    if (err) {
      console.error("DB contact form error:", err);
      return res.status(500).json({ message: "Database error during contact form submission", error: err.message });
    }
    console.log("Contact form submission successful, affected rows:", result.affectedRows);
    res.json({ message: "Contact form submitted successfully" });
  });
});

app.listen(process.env.PORT, () =>
  console.log(`🚀 Server running on port ${process.env.PORT}`)
);