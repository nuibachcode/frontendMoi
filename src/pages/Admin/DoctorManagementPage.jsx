import React, { useState, useEffect } from "react";
import {
  Card,
  Table,
  Button,
  Badge,
  Form,
  InputGroup,
  Row,
  Col,
  Modal,
  Spinner,
  Pagination, // <--- 1. Import thêm Pagination
} from "react-bootstrap";
import axios from "axios";

const DoctorManagementPage = () => {
  // --- STATE ---
  const [doctors, setDoctors] = useState([]);
  const [specialties, setSpecialties] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  // --- PAGINATION STATE ---
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10; // <--- 2. Cố định 10 người / trang

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    id: "",
    email: "",
    password: "",
    fullName: "",
    phone: "",
    address: "",
    specialtyId: "",
  });

  // --- INIT DATA ---
  useEffect(() => {
    fetchDoctors();
    fetchSpecialties();
  }, []);

  // Reset về trang 1 khi tìm kiếm để tránh lỗi đang ở trang 2 mà kết quả tìm kiếm chỉ có 1 trang
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  // 1. Lấy danh sách Bác sĩ
  const fetchDoctors = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(
        "http://localhost:8080/api/users/doctor-info",
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (res.data && res.data.EC === 0) {
        setDoctors(res.data.DT);
      }
    } catch (error) {
      console.log("Lỗi lấy ds bác sĩ:", error);
    }
    setIsLoading(false);
  };

  // 2. Lấy danh sách Chuyên khoa
  const fetchSpecialties = async () => {
    try {
      const res = await axios.get("http://localhost:8080/api/specialties");
      if (res.data && res.data.EC === 0) {
        setSpecialties(res.data.DT);
      }
    } catch (error) {
      console.log(error);
    }
  };

  // --- HANDLERS ---

  // Xử lý Search
  const filteredDoctors = doctors.filter((item) => {
    const searchLower = searchTerm.toLowerCase();
    const docInfo = item.doctor || {};

    return (
      (docInfo.fullName &&
        docInfo.fullName.toLowerCase().includes(searchLower)) ||
      (docInfo.email && docInfo.email.toLowerCase().includes(searchLower)) ||
      (docInfo.phone && docInfo.phone.includes(searchTerm))
    );
  });

  // --- LOGIC PHÂN TRANG (Cắt mảng) ---
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentDoctors = filteredDoctors.slice(
    indexOfFirstItem,
    indexOfLastItem
  );
  const totalPages = Math.ceil(filteredDoctors.length / itemsPerPage);

  // Reset Form
  const resetForm = () => {
    setFormData({
      id: "",
      email: "",
      password: "",
      fullName: "",
      phone: "",
      address: "",
      specialtyId: "",
    });
    setIsEditing(false);
  };

  const handleShowAdd = () => {
    resetForm();
    setShowModal(true);
  };

  // Xử lý Submit Form
  const handleSave = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("token");

    if (!formData.email || !formData.fullName) {
      alert("Vui lòng điền đầy đủ Email và Họ tên!");
      return;
    }

    try {
      let res;
      if (isEditing) {
        alert("Chức năng cập nhật đang phát triển ở Backend!");
      } else {
        res = await axios.post(
          "http://localhost:8080/api/users/doctor-info",
          formData,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
      }

      if (res && res.data.EC === 0) {
        alert(isEditing ? "Cập nhật thành công!" : "Thêm bác sĩ thành công!");
        setShowModal(false);
        fetchDoctors();
      } else if (res) {
        alert(res.data.EM || "Có lỗi xảy ra");
      }
    } catch (error) {
      console.log("Lỗi save:", error);
      alert("Lỗi hệ thống khi lưu dữ liệu");
    }
  };

  // --- UI COMPONENTS ---
  const AvatarCircle = ({ name, avatarUrl }) => {
    if (avatarUrl) {
      return (
        <img
          src={avatarUrl}
          alt={name}
          className="rounded-circle me-3 shadow-sm"
          style={{ width: "45px", height: "45px", objectFit: "cover" }}
        />
      );
    }
    const firstLetter = name ? name.charAt(0).toUpperCase() : "D";
    return (
      <div
        className="d-flex align-items-center justify-content-center rounded-circle bg-primary text-white fw-bold me-3 shadow-sm"
        style={{ width: "45px", height: "45px", fontSize: "1.2rem" }}
      >
        {firstLetter}
      </div>
    );
  };

  // Component render phân trang
  const renderPagination = () => {
    if (totalPages <= 1) return null;

    let items = [];
    for (let number = 1; number <= totalPages; number++) {
      items.push(
        <Pagination.Item
          key={number}
          active={number === currentPage}
          onClick={() => setCurrentPage(number)}
        >
          {number}
        </Pagination.Item>
      );
    }

    return (
      <div className="d-flex justify-content-center mt-3 pt-3 border-top">
        <Pagination>
          <Pagination.First
            onClick={() => setCurrentPage(1)}
            disabled={currentPage === 1}
          />
          <Pagination.Prev
            onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
          />
          {items}
          <Pagination.Next
            onClick={() =>
              setCurrentPage((prev) => Math.min(prev + 1, totalPages))
            }
            disabled={currentPage === totalPages}
          />
          <Pagination.Last
            onClick={() => setCurrentPage(totalPages)}
            disabled={currentPage === totalPages}
          />
        </Pagination>
      </div>
    );
  };

  return (
    <div className="doctor-management container-fluid py-4">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 className="text-primary fw-bold m-0">
            <i className="bi bi-people-fill me-2"></i>Quản Lý Đội Ngũ Bác Sĩ
          </h3>
          <p className="text-muted m-0 mt-1">
            Danh sách và thông tin chi tiết các bác sĩ trong hệ thống
          </p>
        </div>
        <Button
          variant="success"
          className="fw-bold shadow-sm px-4"
          onClick={handleShowAdd}
        >
          <i className="bi bi-person-plus-fill me-2"></i> Thêm Bác Sĩ
        </Button>
      </div>

      {/* Search Bar */}
      <Card className="border-0 shadow-sm mb-4">
        <Card.Body>
          <InputGroup>
            <InputGroup.Text className="bg-white border-end-0">
              <i className="bi bi-search text-muted"></i>
            </InputGroup.Text>
            <Form.Control
              placeholder="Tìm kiếm theo Tên, Email hoặc Số điện thoại..."
              className="border-start-0 ps-0"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </InputGroup>
        </Card.Body>
      </Card>

      {/* Table List */}
      <Card className="border-0 shadow-sm">
        {/* CỐ ĐỊNH CHIỀU CAO: 
            minHeight: '800px' -> Đảm bảo khung luôn cao bằng khoảng 10 dòng
            d-flex flex-column justify-content-between -> Đẩy pagination xuống đáy
        */}
        <Card.Body
          className="p-0 d-flex flex-column justify-content-between"
          style={{ minHeight: "800px" }}
        >
          <div>
            {isLoading ? (
              <div className="text-center p-5">
                <Spinner animation="border" variant="primary" />
              </div>
            ) : (
              <Table hover responsive className="align-middle m-0">
                <thead className="bg-light text-secondary">
                  <tr>
                    <th className="ps-4 py-3">Bác sĩ</th>
                    <th>Chuyên khoa</th>
                    <th>Học vị & Bio</th>
                    <th>Liên hệ</th>
                    <th>Địa chỉ</th>
                    <th>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {/* Render currentDoctors thay vì filteredDoctors */}
                  {currentDoctors.length > 0 ? (
                    currentDoctors.map((item) => {
                      const docInfo = item.doctor || {};
                      const specialtyInfo = item.specialty || {};

                      return (
                        <tr key={item.id} style={{ height: "75px" }}>
                          {" "}
                          {/* Cố định chiều cao dòng nếu muốn đều tăm tắp */}
                          <td className="ps-4">
                            <div className="d-flex align-items-center">
                              <AvatarCircle
                                name={docInfo.fullName}
                                avatarUrl={item.avatar}
                              />
                              <div>
                                <div className="fw-bold text-dark">
                                  {docInfo.fullName || "Chưa cập nhật tên"}
                                </div>
                                <small className="text-muted">
                                  {docInfo.email}
                                </small>
                              </div>
                            </div>
                          </td>
                          <td>
                            {specialtyInfo.nameSpecialty ? (
                              <Badge
                                bg="info"
                                text="dark"
                                className="px-3 py-2 rounded-pill"
                              >
                                {specialtyInfo.nameSpecialty}
                              </Badge>
                            ) : (
                              <span className="text-muted fst-italic small">
                                Chưa cập nhật
                              </span>
                            )}
                          </td>
                          <td>
                            <div
                              className="fw-semibold text-primary"
                              style={{ fontSize: "0.9rem" }}
                            >
                              {item.lever || "Bác sĩ"}
                            </div>
                            <div
                              className="text-muted small d-inline-block text-truncate"
                              style={{ maxWidth: "200px" }}
                              title={item.bio}
                            >
                              {item.bio || "--"}
                            </div>
                          </td>
                          <td>
                            {docInfo.phone ? (
                              <span className="fw-semibold">
                                {docInfo.phone}
                              </span>
                            ) : (
                              <span className="text-muted">--</span>
                            )}
                          </td>
                          <td>
                            <span
                              className="text-muted small d-inline-block text-truncate"
                              style={{ maxWidth: "150px" }}
                              title={docInfo.address}
                            >
                              {docInfo.address || "--"}
                            </span>
                          </td>
                          <td>
                            <Badge bg="success" className="dot-badge">
                              Hoạt động
                            </Badge>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="6" className="text-center py-5 text-muted">
                        Không tìm thấy bác sĩ nào.
                      </td>
                    </tr>
                  )}
                </tbody>
              </Table>
            )}
          </div>

          {/* Render Pagination ở dưới cùng */}
          <div className="pb-3">{renderPagination()}</div>
        </Card.Body>
      </Card>

      {/* --- MODAL (Giữ nguyên) --- */}
      <Modal
        show={showModal}
        onHide={() => setShowModal(false)}
        size="lg"
        centered
      >
        <Modal.Header closeButton className="bg-primary text-white">
          <Modal.Title className="fw-bold">
            {isEditing ? "Cập Nhật Thông Tin Bác Sĩ" : "Thêm Bác Sĩ Mới"}
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSave}>
          <Modal.Body className="p-4">
            <Row className="g-3">
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="fw-semibold">
                    Họ và Tên <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="VD: Nguyễn Văn A"
                    required
                    value={formData.fullName}
                    onChange={(e) =>
                      setFormData({ ...formData, fullName: e.target.value })
                    }
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="fw-semibold">
                    Email Đăng nhập <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    type="email"
                    placeholder="doctor@gmail.com"
                    required
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    disabled={isEditing}
                  />
                </Form.Group>
              </Col>

              {!isEditing && (
                <Col md={12}>
                  <Form.Group>
                    <Form.Label className="fw-semibold">Mật khẩu</Form.Label>
                    <Form.Control
                      type="password"
                      placeholder="Mặc định: 123456"
                      value={formData.password}
                      onChange={(e) =>
                        setFormData({ ...formData, password: e.target.value })
                      }
                    />
                    <Form.Text className="text-muted">
                      Nếu để trống, mật khẩu mặc định là 123456
                    </Form.Text>
                  </Form.Group>
                </Col>
              )}

              <Col md={6}>
                <Form.Group>
                  <Form.Label className="fw-semibold">Số điện thoại</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="09xxxx"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="fw-semibold">Chuyên khoa</Form.Label>
                  <Form.Select
                    value={formData.specialtyId}
                    onChange={(e) =>
                      setFormData({ ...formData, specialtyId: e.target.value })
                    }
                  >
                    <option value="">-- Chọn chuyên khoa --</option>
                    {specialties.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nameSpecialty}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={12}>
                <Form.Group>
                  <Form.Label className="fw-semibold">Địa chỉ</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="Địa chỉ phòng khám / nhà riêng"
                    value={formData.address}
                    onChange={(e) =>
                      setFormData({ ...formData, address: e.target.value })
                    }
                  />
                </Form.Group>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Hủy bỏ
            </Button>
            <Button variant="primary" type="submit" className="fw-bold">
              {isEditing ? "Lưu Thay Đổi" : "Tạo Tài Khoản"}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
};

export default DoctorManagementPage;
