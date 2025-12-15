import React, { useState, useEffect } from "react";
import {
  Container,
  Card,
  Table,
  Form,
  Button,
  Modal,
  Row,
  Col,
  Badge,
  Spinner,
  InputGroup,
  Pagination,
} from "react-bootstrap";
import axios from "axios";

const ServiceManagement = () => {
  // --- DATA STATE ---
  const [services, setServices] = useState([]);
  const [specialties, setSpecialties] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  // --- FILTER & PAGINATION STATE ---
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(5);

  // --- MODAL STATE ---
  const [showModal, setShowModal] = useState(false);
  const [currentService, setCurrentService] = useState({
    id: null,
    nameService: "",
    price: "",
    duration: "",
    description: "",
    specialtyId: "",
  });

  useEffect(() => {
    fetchServices();
    fetchSpecialties();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  // --- API CALLS ---
  const fetchServices = async () => {
    setIsLoading(true);
    try {
      const res = await axios.get("http://localhost:8080/api/services");
      if (res.data.EC === 0) {
        setServices(res.data.DT);
      }
    } catch (error) {
      console.log("Lỗi:", error);
    }
    setIsLoading(false);
  };

  const fetchSpecialties = async () => {
    try {
      const res = await axios.get("http://localhost:8080/api/specialties");
      if (res.data.EC === 0) setSpecialties(res.data.DT);
    } catch (error) {
      console.log("Lỗi:", error);
    }
  };

  // --- LOGIC XỬ LÝ DATA ---
  const filteredServices = services.filter((item) =>
    item.nameService.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredServices.slice(
    indexOfFirstItem,
    indexOfLastItem
  );
  const totalPages = Math.ceil(filteredServices.length / itemsPerPage);

  const handlePageChange = (pageNumber) => setCurrentPage(pageNumber);

  // --- HANDLERS ---
  const handleClose = () => {
    setShowModal(false);
    setCurrentService({
      id: null,
      nameService: "",
      price: "",
      duration: "",
      description: "",
      specialtyId: "",
    });
  };

  const handleShow = (service = null) => {
    // Logic này vẫn giữ để dùng cho nút "Thêm Dịch vụ"
    if (service) {
      setCurrentService({
        id: service.id,
        nameService: service.nameService || "",
        price: service.price || "",
        duration: service.duration || "",
        description: service.description || "",
        specialtyId: service.Specialty
          ? service.Specialty.id
          : service.specialtyId || "",
      });
    } else {
      setCurrentService({
        id: null,
        nameService: "",
        price: "",
        duration: "",
        description: "",
        specialtyId: "",
      });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("token");
    try {
      let res;
      const payload = {
        nameService: currentService.nameService,
        price: currentService.price,
        duration: currentService.duration,
        description: currentService.description,
        specialtyId: currentService.specialtyId,
      };

      if (currentService.id) {
        res = await axios.put(
          `http://localhost:8080/api/services/${currentService.id}`,
          payload,
          { headers: { Authorization: `Bearer ${token}` } }
        );
      } else {
        res = await axios.post("http://localhost:8080/api/services", payload, {
          headers: { Authorization: `Bearer ${token}` },
        });
      }

      if (res.data.EC === 0) {
        alert(
          currentService.id ? "Cập nhật thành công!" : "Thêm mới thành công!"
        );
        fetchServices();
        handleClose();
      } else {
        alert(res.data.EM);
      }
    } catch (error) {
      alert("Lỗi hệ thống");
    }
  };

  // --- RENDER UI ---
  return (
    <Container fluid className="py-4 bg-white min-vh-100">
      {/* Header & Filter Section */}
      <Card className="shadow-sm border-0 mb-4 rounded-4">
        <Card.Body>
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-center mb-4">
            <div>
              <h3 className="text-primary fw-bold m-0">
                <i className="bi bi-hdd-stack-fill me-2"></i>Quản lý Dịch vụ
              </h3>
              <p className="text-muted m-0">
                Quản lý danh sách và thông tin dịch vụ khám bệnh
              </p>
            </div>
            <Button
              variant="primary"
              className="px-4 fw-bold shadow-sm mt-3 mt-md-0"
              onClick={() => handleShow()}
            >
              <i className="bi bi-plus-lg me-2"></i> Thêm Dịch vụ
            </Button>
          </div>

          <Row className="g-3">
            <Col md={12}>
              <InputGroup>
                <InputGroup.Text className="bg-white border-end-0">
                  <i className="bi bi-search text-muted"></i>
                </InputGroup.Text>
                <Form.Control
                  placeholder="Tìm kiếm theo tên dịch vụ..."
                  className="border-start-0"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </InputGroup>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Table Section */}
      <Card className="shadow border-0 rounded-4 overflow-hidden">
        <Card.Body
          className="p-0 d-flex flex-column justify-content-between"
          style={{ minHeight: "550px" }}
        >
          <div>
            {isLoading ? (
              <div className="text-center p-5">
                <Spinner animation="border" variant="primary" />
              </div>
            ) : (
              <Table hover responsive className="align-middle m-0">
                {/* HEAD: Đã xóa cột Giá và Thao tác */}
                <thead className="bg-white text-dark border-bottom">
                  <tr>
                    <th className="ps-4 py-3">#</th>
                    <th>Tên Dịch vụ</th>
                    <th>Chuyên khoa</th>
                    <th>Thời lượng</th>
                  </tr>
                </thead>
                <tbody>
                  {currentItems.length > 0 ? (
                    currentItems.map((service, index) => (
                      <tr key={service.id} style={{ height: "70px" }}>
                        <td className="ps-4 fw-bold text-muted">
                          #{service.id}
                        </td>
                        <td>
                          <span className="fw-bold text-dark">
                            {service.nameService}
                          </span>
                          {/* Đã XÓA phần mô tả (description) ở đây theo yêu cầu */}
                        </td>
                        <td>
                          {service.Specialty ? (
                            <Badge
                              bg="info"
                              className="text-dark bg-opacity-25 border border-info"
                            >
                              {service.Specialty.nameSpecialty}
                            </Badge>
                          ) : (
                            <span className="text-muted small">--</span>
                          )}
                        </td>
                        {/* Đã XÓA cột Giá (Price) */}
                        <td>
                          <Badge bg="light" text="dark" className="border">
                            {service.duration} phút
                          </Badge>
                        </td>
                        {/* Đã XÓA cột Thao tác (Action) */}
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="4" className="text-center py-5 text-muted">
                        Không tìm thấy dữ liệu phù hợp
                      </td>
                    </tr>
                  )}
                </tbody>
              </Table>
            )}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="d-flex justify-content-center p-3 border-top">
              <Pagination className="m-0">
                <Pagination.Prev
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                />
                {[...Array(totalPages)].map((_, i) => (
                  <Pagination.Item
                    key={i + 1}
                    active={i + 1 === currentPage}
                    onClick={() => handlePageChange(i + 1)}
                  >
                    {i + 1}
                  </Pagination.Item>
                ))}
                <Pagination.Next
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                />
              </Pagination>
            </div>
          )}
        </Card.Body>
      </Card>

      {/* Modal vẫn giữ nguyên để chức năng THÊM MỚI hoạt động */}
      <Modal
        show={showModal}
        onHide={handleClose}
        size="lg"
        centered
        backdrop="static"
      >
        <Modal.Header closeButton className="bg-primary text-white">
          <Modal.Title>
            {currentService.id ? "Cập nhật Dịch vụ" : "Thêm Dịch vụ mới"}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-4">
          <Form onSubmit={handleSubmit}>
            <Row className="g-3">
              <Col md={12}>
                <Form.Group>
                  <Form.Label>
                    Tên dịch vụ <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    type="text"
                    value={currentService.nameService}
                    onChange={(e) =>
                      setCurrentService({
                        ...currentService,
                        nameService: e.target.value,
                      })
                    }
                    required
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>
                    Giá (VNĐ) <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    type="number"
                    value={currentService.price}
                    onChange={(e) =>
                      setCurrentService({
                        ...currentService,
                        price: e.target.value,
                      })
                    }
                    required
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>
                    Thời lượng (phút) <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    type="number"
                    step="15"
                    value={currentService.duration}
                    onChange={(e) =>
                      setCurrentService({
                        ...currentService,
                        duration: e.target.value,
                      })
                    }
                    required
                  />
                </Form.Group>
              </Col>
              <Col md={12}>
                <Form.Group>
                  <Form.Label>Chuyên khoa</Form.Label>
                  <Form.Select
                    value={currentService.specialtyId}
                    onChange={(e) =>
                      setCurrentService({
                        ...currentService,
                        specialtyId: e.target.value,
                      })
                    }
                    required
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
                  <Form.Label>Mô tả</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={3}
                    value={currentService.description}
                    onChange={(e) =>
                      setCurrentService({
                        ...currentService,
                        description: e.target.value,
                      })
                    }
                  />
                </Form.Group>
              </Col>
            </Row>
            <div className="d-flex justify-content-end mt-4 gap-2">
              <Button variant="secondary" onClick={handleClose}>
                Đóng
              </Button>
              <Button variant="primary" type="submit">
                Lưu thay đổi
              </Button>
            </div>
          </Form>
        </Modal.Body>
      </Modal>
    </Container>
  );
};

export default ServiceManagement;
