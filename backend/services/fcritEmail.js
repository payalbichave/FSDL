/**
 * FCRIT Email Parser
 * Pattern: {rollno}@{dept_code}.fcrit.ac.in
 * Example: 1023106@comp.fcrit.ac.in
 *
 * - Roll number is an opaque identifier (no year/dept encoding)
 * - Department is detected from the subdomain (comp, cse, extc, elec, mech)
 * - Semester must be selected manually by the student
 */

const DEPT_MAP = {
  comp:  'Computer Engineering',
  it:    'Information Technology',
  cse:   'Computer Science and Engineering',
  extc:  'Electronics and Telecommunication Engineering',
  elec:  'Electrical Engineering',
  mech:  'Mechanical Engineering',
};

const DEPT_CODES = Object.keys(DEPT_MAP);

/**
 * Validate and parse an FCRIT email address.
 * @param {string} email
 * @returns {{ valid, rollNo, deptCode, department, isFaculty, error }}
 */
function parseFCRITEmail(email) {
  if (!email) return { valid: false, error: 'Email is required' };

  const lower = email.toLowerCase().trim();

  // Student email: rollno@dept.fcrit.ac.in
  const studentMatch = lower.match(/^([a-z0-9]+)@(\w+)\.fcrit\.ac\.in$/);
  if (studentMatch) {
    const rollNo = studentMatch[1];
    const deptCode = studentMatch[2];

    if (!DEPT_MAP[deptCode]) {
      return {
        valid: false,
        error: `Unknown department "${deptCode}". Valid codes: ${DEPT_CODES.join(', ')}`,
      };
    }

    return {
      valid: true,
      rollNo,
      deptCode,
      department: DEPT_MAP[deptCode],
      isFaculty: false,
    };
  }

  // Faculty/staff email: name@fcrit.ac.in
  if (lower.endsWith('@fcrit.ac.in')) {
    return { valid: true, rollNo: null, deptCode: null, department: null, isFaculty: true };
  }

  return { valid: false, error: 'Please use your FCRIT email (rollno@dept.fcrit.ac.in)' };
}

module.exports = { parseFCRITEmail, DEPT_MAP, DEPT_CODES };
