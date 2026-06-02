

// contract CredHire {
//     struct User {
//         string name;
//         string email;
//         string role;
//         address wallet;
//         bool registered;
//     }

//     mapping(address => User) public users;
//     mapping(address => bool) public verifiedUniversities;
//     mapping(address => bool) public verifiedStudents;
//     address public admin;
    
//     struct Certificate {
//         address student;
//         address university;
//         string ipfsHash;
//         uint256 issuedAt;
//         string title;
//         string certType;
//         string category;
//         bool revoked;
//     }

//     Certificate[] public certificates;
    
//     event CertificateIssued(
//         address indexed student,
//         address indexed university,
//         string ipfsHash,
//         uint256 issuedAt
//     );

//     // ✅ ADD CONSTRUCTOR
//     constructor() {
//         admin = msg.sender;
//         verifiedUniversities[msg.sender] = true;
//     }

//     function registerUser(
//         string memory _name,
//         string memory _email,
//         string memory _role
//     ) public {
//         users[msg.sender] = User(
//             _name,
//             _email,
//             _role,
//             msg.sender,
//             true
//         );
//     }

//     // ✅ FIXED: Return registered status
//     function getUser(address _addr)
//         public
//         view
//         returns (
//             string memory name,
//             string memory email,
//             string memory role,
//             address wallet,
//             bool registered
//         )
//     {
//         User memory u = users[_addr];
//         return (u.name, u.email, u.role, u.wallet, u.registered);
//     }

//     // 2-parameter version (original)
//     function issueCertificate(
//         address _student,
//         string memory _ipfsHash
//     ) public {
//         require(users[msg.sender].registered, "University not registered");
//         require(users[_student].registered, "Student not registered");

//         certificates.push(
//             Certificate({
//                 student: _student,
//                 university: msg.sender,
//                 ipfsHash: _ipfsHash,
//                 issuedAt: block.timestamp,
//                 title: "",
//                 certType: "",
//                 category: "",
//                 revoked: false
//             })
//         );

//         emit CertificateIssued(_student, msg.sender, _ipfsHash, block.timestamp);
//     }

//     // 5-parameter version
//     function issueCertificate(
//         address _student,
//         string memory _ipfsHash,
//         string memory _title,
//         string memory _certType,
//         string memory _category
//     ) public returns (uint256) {
//         require(users[msg.sender].registered, "University not registered");
//         require(users[_student].registered, "Student not registered");
        
//         certificates.push(
//             Certificate({
//                 student: _student,
//                 university: msg.sender,
//                 ipfsHash: _ipfsHash,
//                 issuedAt: block.timestamp,
//                 title: _title,
//                 certType: _certType,
//                 category: _category,
//                 revoked: false
//             })
//         );
        
//         emit CertificateIssued(_student, msg.sender, _ipfsHash, block.timestamp);
        
//         return certificates.length - 1;
//     }
    
//     function getCertificateCount() public view returns(uint256) {
//         return certificates.length;
//     }

//     function getCertificate(uint256 index)
//         public
//         view
//         returns(
//             address student,
//             address university,
//             string memory ipfsHash,
//             uint256 issuedAt
//         )
//     {
//         require(index < certificates.length, "Invalid index");
//         Certificate memory cert = certificates[index];
//         return (
//             cert.student,
//             cert.university,
//             cert.ipfsHash,
//             cert.issuedAt
//         );
//     }
    
//     function getCertificateDetails(uint256 index)
//         public
//         view
//         returns (
//             address student,
//             address university,
//             string memory ipfsHash,
//             string memory title,
//             string memory certType,
//             string memory category,
//             uint256 issuedAt,
//             bool revoked
//         )
//     {
//         require(index < certificates.length, "Invalid index");
//         Certificate memory cert = certificates[index];
//         return (
//             cert.student,
//             cert.university,
//             cert.ipfsHash,
//             cert.title,
//             cert.certType,
//             cert.category,
//             cert.issuedAt,
//             cert.revoked
//         );
//     }
    
//     function getStudentCertificates(address _student)
//         public
//         view
//         returns (uint256[] memory)
//     {
//         uint256 count = 0;
//         for (uint256 i = 0; i < certificates.length; i++) {
//             if (certificates[i].student == _student) {
//                 count++;
//             }
//         }
        
//         uint256[] memory result = new uint256[](count);
//         uint256 index = 0;
//         for (uint256 i = 0; i < certificates.length; i++) {
//             if (certificates[i].student == _student) {
//                 result[index] = i;
//                 index++;
//             }
//         }
//         return result;
//     }
    
//     function verifyByIpfsHash(string memory _ipfsHash)
//         public
//         view
//         returns (
//             bool found,
//             uint256 certificateId,
//             address student,
//             address university,
//             uint256 issuedAt,
//             bool valid
//         )
//     {
//         for (uint256 i = 0; i < certificates.length; i++) {
//             if (keccak256(bytes(certificates[i].ipfsHash)) == keccak256(bytes(_ipfsHash))) {
//                 Certificate memory cert = certificates[i];
//                 return (
//                     true,
//                     i,
//                     cert.student,
//                     cert.university,
//                     cert.issuedAt,
//                     !cert.revoked
//                 );
//             }
//         }
//         return (false, 0, address(0), address(0), 0, false);
//     }
    
//     function verifyUniversity(address _university, bool _verified) public {
//         require(msg.sender == admin, "Only admin");
//         verifiedUniversities[_university] = _verified;
//     }
    
//     function verifyStudent(address _student, bool _verified) public {
//         require(msg.sender == admin || verifiedUniversities[msg.sender], "Not authorized");
//         verifiedStudents[_student] = _verified;
//     }
    
//     function isVerifiedUniversity(address _addr) public view returns (bool) {
//         return verifiedUniversities[_addr];
//     }
    
//     function isVerifiedStudent(address _addr) public view returns (bool) {
//         return verifiedStudents[_addr];
//     }
// }



// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract CredHire {

    // ===================== USERS =====================

    address public admin;

    enum Role { Admin, University, Student }
    struct User {
        string name;
        string email;
        Role role;
        address wallet;
        bool registered;
    }

    mapping(address => User) public users;
    mapping(address => bool) public verifiedUniversities;
    mapping(address => bool) public verifiedStudents;
    mapping(address => address) public studentToUniversity;
    mapping(bytes32 => bool) public certExists;

    constructor() {
        admin = msg.sender;

        users[msg.sender] = User(
            "Admin",
            "admin@credhire.com",
            Role.Admin,
            msg.sender,
            true
        );

        verifiedUniversities[msg.sender] = true;
    }

    // ===================== USER MANAGEMENT =====================

    function registerUser(
        string memory _name,
        string memory _email,
        Role _role
    ) public {
        require(!users[msg.sender].registered, "Already registered");

        users[msg.sender] = User(
            _name,
            _email,
            _role,
            msg.sender,
            true
        );
    }

    function getUser(address _addr)
        public
        view
        returns (
            string memory,
            string memory,
            Role,
            address,
            bool
        )
    {
        User memory u = users[_addr];
        return (u.name, u.email, u.role, u.wallet, u.registered);
    }

    function verifyUniversity(address _university, bool _status) public {
        require(msg.sender == admin, "Only admin");
        verifiedUniversities[_university] = _status;
    }

    function verifyStudent(address _student, bool _status) public {
        require(
            msg.sender == admin || verifiedUniversities[msg.sender],
            "Not authorized"
        );
        verifiedStudents[_student] = _status;
    }

    function isVerifiedUniversity(address _addr) public view returns (bool) {
        return verifiedUniversities[_addr];
    }

    function isVerifiedStudent(address _addr) public view returns (bool) {
        return verifiedStudents[_addr];
    }

    function assignStudentToUniversity(address _student) public {
    require(verifiedUniversities[msg.sender], "Not university");
    require(studentToUniversity[_student] == address(0), "Already assigned");
    studentToUniversity[_student] = msg.sender;
    }

    // ===================== CERTIFICATES =====================

    struct Certificate {
        address student;
        address university;
        bytes32 certHash; // HASH instead of IPFS string
        uint256 issuedAt;
        string title;
        string certType;
        string category;
        bool revoked;
    }

    uint256 public certCount;

    mapping(uint256 => Certificate) public certificates;
    mapping(bytes32 => uint256) public certHashToId;
    mapping(address => uint256[]) public studentCertificates;

    event CertificateIssued(
        uint256 certId,
        address student,
        address university,
        bytes32 certHash
    );

    event CertificateRevoked(uint256 certId);


    function issueCertificate(
        address _student,
        bytes32 _certHash,
        string memory _title,
        string memory _certType,
        string memory _category
    ) public {

        require(users[msg.sender].registered, "Not registered");
        require(verifiedUniversities[msg.sender], "Not verified university");
        require(verifiedStudents[_student], "Student not verified");
        require(studentToUniversity[_student] == msg.sender,"Student not assigned to this university");

        require(
            users[msg.sender].role == Role.University,
            "Only university role allowed"
        );

        require(_certHash != bytes32(0), "Invalid hash");
        require(!certExists[_certHash], "Certificate already exists");

        certificates[certCount] = Certificate(
            _student,
            msg.sender,
            _certHash,
            block.timestamp,
            _title,
            _certType,
            _category,
            false
        );

        certHashToId[_certHash] = certCount;
        studentCertificates[_student].push(certCount);

        certExists[_certHash] = true;

        emit CertificateIssued(certCount, _student, msg.sender, _certHash);

        certCount++;
    }

    // ===================== VIEW FUNCTIONS =====================

    function getCertificate(uint256 _id)
        public
        view
        returns (
            address,
            address,
            bytes32,
            uint256,
            string memory,
            string memory,
            string memory,
            bool
        )
    {
        require(_id < certCount, "Invalid ID");

        Certificate memory cert = certificates[_id];

        return (
            cert.student,
            cert.university,
            cert.certHash,
            cert.issuedAt,
            cert.title,
            cert.certType,
            cert.category,
            cert.revoked
        );
    }

    function getStudentCertificates(address _student)
        public
        view
        returns (uint256[] memory)
    {
        return studentCertificates[_student];
    }

    // ===================== VERIFICATION =====================

    function verifyCertificate(bytes32 _hash)
        public
        view
        returns (
            bool valid,
            uint256 certId,
            address student,
            address university,
            uint256 issuedAt
        )
    {
        uint256 id = certHashToId[_hash];
        require(certExists[_hash], "Certificate not found");

Certificate memory cert = certificates[id];

        return (
            !cert.revoked,
            id,
            cert.student,
            cert.university,
            cert.issuedAt
        );
    }

    // ===================== REVOCATION =====================

    function revokeCertificate(uint256 _id) public {
        require(_id < certCount, "Invalid ID");
        require(
            msg.sender == certificates[_id].university,
            "Not allowed"
        );

        certificates[_id].revoked = true;

        emit CertificateRevoked(_id);
    }

// ===================== STUDENT UPLOAD CERTIFICATE AND VERIFICATION =====================
    struct PendingCert {
    address student;
    bytes32 certHash;
    string title;
    string certType;
    string category;
    bool approved;
}

mapping(uint256 => PendingCert) public pendingCerts;
uint256 public pendingCount;

function submitCertificate(
    bytes32 _certHash,
    string memory _title,
    string memory _certType,
    string memory _category
) public {
    require(_certHash != bytes32(0), "Invalid hash");
    require(!certExists[_certHash], "Certificate already exists");
    require(verifiedStudents[msg.sender], "Not verified student");
    require(studentToUniversity[msg.sender] != address(0),"Student not assigned to any university");

    pendingCerts[pendingCount] = PendingCert(
        msg.sender,
        _certHash,
        _title,
        _certType,
        _category,
        false
    );

    pendingCount++;
}

function approveCertificate(uint256 _id) public {

    require(_id < pendingCount, "Invalid pending ID");
    require(verifiedUniversities[msg.sender], "Not verified university");
    require(
    users[msg.sender].role == Role.University,
    "Only university role allowed"
);
    require(pendingCerts[_id].student != address(0), "Invalid pending cert");

    PendingCert storage p = pendingCerts[_id];

    require(!p.approved, "Already approved");

    require(
        studentToUniversity[p.student] == msg.sender,
        "Not your student"
    );

    require(!certExists[p.certHash], "Already issued");

    certificates[certCount] = Certificate(
        p.student,
        msg.sender,
        p.certHash,
        block.timestamp,
        p.title,
        p.certType,
        p.category,
        false
    );

    certHashToId[p.certHash] = certCount;
    studentCertificates[p.student].push(certCount);

    certExists[p.certHash] = true;

    p.approved = true;

    certCount++;
}

// ===================== PLACEMENTS =====================

struct Placement {
    address student;
    address university;
    string companyName;
    uint256 packageOffered; // store in smallest unit (e.g., 100000 = 1 LPA)
    uint256 placedAt;
}

uint256 public placementCount;

mapping(uint256 => Placement) public placements;
mapping(address => uint256[]) public studentPlacements;

event PlacementRecorded(
    uint256 id,
    address student,
    address university,
    string companyName,
    uint256 packageOffered
);


/// @notice Add placement for ONE student (optional use)
function addPlacement(
    address _student,
    string memory _company,
    uint256 _package
) public {

    require(verifiedUniversities[msg.sender], "Not verified university");
    require(verifiedStudents[_student], "Student not verified");

    // OPTIONAL: ensure student belongs to university
    require(
        studentToUniversity[_student] == msg.sender,
        "Not your student"
    );

    placements[placementCount] = Placement(
        _student,
        msg.sender,
        _company,
        _package,
        block.timestamp
    );

    studentPlacements[_student].push(placementCount);

    emit PlacementRecorded(
        placementCount,
        _student,
        msg.sender,
        _company,
        _package
    );

    placementCount++;
}


/// @notice Add placement for MULTIPLE students (USE THIS 🔥)
function addPlacementsBulk(
    address[] memory _students,
    string memory _company,
    uint256 _package
) public {

    require(verifiedUniversities[msg.sender], "Not verified university");

    for (uint i = 0; i < _students.length; i++) {

        require(verifiedStudents[_students[i]], "Student not verified");

        require(
            studentToUniversity[_students[i]] == msg.sender,
            "Not your student"
        );

        placements[placementCount] = Placement(
            _students[i],
            msg.sender,
            _company,
            _package,
            block.timestamp
        );

        studentPlacements[_students[i]].push(placementCount);

        emit PlacementRecorded(
            placementCount,
            _students[i],
            msg.sender,
            _company,
            _package
        );

        placementCount++;
    }
}


/// @notice Get all placements of a student
function getStudentPlacements(address _student)
    public
    view
    returns (uint256[] memory)
{
    return studentPlacements[_student];
}
}